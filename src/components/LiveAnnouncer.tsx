'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type AnnouncePoliteness = 'polite' | 'assertive';

interface LiveAnnouncerContextValue {
  announce: (message: string, politeness?: AnnouncePoliteness) => void;
}

const LiveAnnouncerContext = createContext<LiveAnnouncerContextValue>({
  announce: () => {},
});

const REANNOUNCE_DELAY_MS = 50;

export function LiveAnnouncerProvider({ children }: { children: ReactNode }) {
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');

  const politeMessageRef = useRef('');
  const assertiveMessageRef = useRef('');
  const timersRef = useRef<{ polite: number | null; assertive: number | null }>({
    polite: null,
    assertive: null,
  });

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      if (timers.polite !== null) {
        window.clearTimeout(timers.polite);
      }
      if (timers.assertive !== null) {
        window.clearTimeout(timers.assertive);
      }
    };
  }, []);

  const announce = useCallback(
    (message: string, politeness: AnnouncePoliteness = 'polite') => {
      const trimmed = message.trim();
      if (!trimmed) return;

      const isAssertive = politeness === 'assertive';
      const timerKey = isAssertive ? 'assertive' : 'polite';
      const currentRef = isAssertive ? assertiveMessageRef : politeMessageRef;
      const setMessage = isAssertive ? setAssertiveMessage : setPoliteMessage;

      if (timersRef.current[timerKey] !== null) {
        window.clearTimeout(timersRef.current[timerKey]);
        timersRef.current[timerKey] = null;
      }

      if (currentRef.current === trimmed) {
        currentRef.current = '';
        setMessage('');
        timersRef.current[timerKey] = window.setTimeout(() => {
          currentRef.current = trimmed;
          setMessage(trimmed);
          timersRef.current[timerKey] = null;
        }, REANNOUNCE_DELAY_MS);
        return;
      }

      currentRef.current = trimmed;
      setMessage(trimmed);
    },
    []
  );

  const value = useMemo(() => ({ announce }), [announce]);

  return (
    <LiveAnnouncerContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {politeMessage}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {assertiveMessage}
      </div>
    </LiveAnnouncerContext.Provider>
  );
}

export function useAnnounce() {
  return useContext(LiveAnnouncerContext);
}
