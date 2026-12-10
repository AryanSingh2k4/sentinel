'use client';

import { useState } from 'react';
import { Check, GitPullRequest, Pause, Play, Sparkles, Terminal } from 'lucide-react';
import { SentinelMark } from '@/components/SentinelMark';

export function LoginScene() {
  const [animationsPaused, setAnimationsPaused] = useState(false);
  const pauseStyle = animationsPaused ? { animationPlayState: 'paused' as const } : undefined;

  return (
    <div className="relative h-[520px] w-full">
      <div
        aria-hidden="true"
        data-animations-paused={animationsPaused ? 'true' : 'false'}
        className={`relative h-full w-full${animationsPaused ? ' login-scene-paused' : ''}`}
      >
        <svg
          viewBox="0 0 640 520"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="scene-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
            </radialGradient>
            <pattern id="scene-dots" width="26" height="26" patternUnits="userSpaceOnUse">
              <circle cx="1.4" cy="1.4" r="1.1" fill="currentColor" opacity="0.07" />
            </pattern>
          </defs>

          <rect width="640" height="520" fill="url(#scene-dots)" />
          <circle cx="320" cy="260" r="220" fill="url(#scene-glow)" />
          <circle cx="320" cy="260" r="190" fill="none" stroke="var(--border)" strokeWidth="1" />
          <circle
            cx="320"
            cy="260"
            r="140"
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="2 7"
          />
          <circle
            cx="320"
            cy="260"
            r="94"
            fill="none"
            stroke="var(--primary)"
            strokeOpacity="0.18"
            strokeWidth="1"
          />
          <circle
            cx="320"
            cy="260"
            r="104"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="1"
            className="animate-pulse-soft"
            style={pauseStyle}
          />

          <g
            className="animate-orbit"
            style={{ transformOrigin: '320px 260px', ...pauseStyle }}
          >
            <circle cx="320" cy="70" r="5" fill="var(--primary)" />
            <circle cx="510" cy="260" r="4" fill="var(--success)" />
            <circle cx="320" cy="450" r="4" fill="var(--warning)" />
            <circle cx="130" cy="260" r="4" fill="var(--info)" />
          </g>

          <path
            d="M 320 168 A 92 92 0 1 1 318 168"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="1"
            className="animate-draw"
            style={pauseStyle}
          />
          <circle cx="320" cy="168" r="4" fill="var(--primary)" />
        </svg>

        <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center">
          <SentinelMark className="h-24 w-auto drop-shadow-[0_18px_40px_rgba(201,100,66,0.28)]" />
        </div>

        <div
          className="animate-float absolute left-0 top-4 z-10 w-[205px] rounded-[16px] border border-border bg-card/95 p-4 shadow-[0_24px_60px_-34px_rgba(26,25,23,0.4)]"
          style={pauseStyle}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-success/10 text-success">
              <Check className="h-4 w-4" />
            </span>
            <div>
              <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
                Scan complete
              </p>
              <p className="mt-0.5 text-[12px] font-semibold text-foreground">
                24 endpoints mapped
              </p>
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-[76%] rounded-full bg-success" />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[8.5px] text-muted-foreground">
            <span>3 findings</span>
            <span>2 triaged</span>
          </div>
        </div>

        <div
          className="animate-float-slow absolute right-0 top-0 z-10 w-[195px] rounded-[16px] border border-border bg-card/95 p-4 shadow-[0_24px_60px_-34px_rgba(26,25,23,0.4)]"
          style={{ animationDelay: '-2.4s', ...pauseStyle }}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
              AI triage
            </span>
            <Sparkles className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="mt-2 flex items-end justify-between">
            <p className="font-serif text-[26px] leading-none text-foreground">
              3 <span className="text-muted-foreground">→</span> 1
            </p>
            <span className="rounded-full border border-success/20 bg-success/10 px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider text-success">
              verified
            </span>
          </div>
          <p className="mt-2 text-[10.5px] leading-4 text-muted-foreground">
            2 false positives filtered before alerting.
          </p>
        </div>

        <div
          className="animate-float-slow absolute bottom-14 left-1 z-10 w-[210px] rounded-[16px] border border-border bg-card/95 p-4 shadow-[0_24px_60px_-34px_rgba(26,25,23,0.4)]"
          style={{ animationDelay: '-4.2s', ...pauseStyle }}
        >
          <div className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-info" />
            <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
              Evidence attached
            </span>
          </div>
          <p className="mt-2 font-mono text-[10.5px] leading-4 text-foreground">
            GET /api/users?id=1
          </p>
          <p className="mt-0.5 text-[10.5px] leading-4 text-muted-foreground">
            200 OK · reflected payload · cURL PoC
          </p>
        </div>

        <div
          className="animate-float absolute bottom-0 right-0 z-10 w-[200px] rounded-[16px] border border-border bg-card/95 p-4 shadow-[0_24px_60px_-34px_rgba(26,25,23,0.4)]"
          style={{ animationDelay: '-1.2s', ...pauseStyle }}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
              PR opened
            </span>
            <GitPullRequest className="h-3.5 w-3.5 text-primary" />
          </div>
          <p className="mt-2 font-mono text-[10.5px] text-foreground">sentinel/patch-9f3c</p>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-success">
            <Check className="h-3 w-3" />
            Sandbox verified
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setAnimationsPaused((paused) => !paused)}
        aria-pressed={animationsPaused}
        className="absolute bottom-0 left-1 z-20 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground shadow-sm transition-colors hover:bg-secondary hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
      >
        {animationsPaused ? (
          <>
            <Play aria-hidden="true" className="h-3 w-3" />
            <span>Play animations</span>
          </>
        ) : (
          <>
            <Pause aria-hidden="true" className="h-3 w-3" />
            <span>Pause animations</span>
          </>
        )}
      </button>
    </div>
  );
}
