'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { ThemeToggle } from '@/components/theme-toggle';
import { SentinelLogo } from '@/components/SentinelLogo';
import { FormField } from '@/components/ui/FormField';
import { AlertBanner } from '@/components/ui/AlertBanner';

export default function UpdatePasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [invalidFields, setInvalidFields] = useState<{
    password?: boolean;
    confirmPassword?: boolean;
  }>({});
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const errorBannerId = useId();

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || !confirmPassword) {
      setInvalidFields({
        password: !password,
        confirmPassword: !confirmPassword,
      });
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setInvalidFields({ password: true, confirmPassword: true });
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError(null);
    setInvalidFields({});

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setInvalidFields({ password: true, confirmPassword: true });
      setError(error.message);
      setLoading(false);
    } else {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 font-sans text-foreground relative transition-colors duration-150">
      
      {/* Top Right Theme Toggle */}
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      {/* Header outside the card */}
      <div className="mb-8 flex flex-col items-center space-y-3 text-center">
        <SentinelLogo className="h-9 w-auto" />
        <div className="space-y-1">
          <h1 className="text-[24px] font-serif font-medium tracking-tight text-foreground">
            Update Password
          </h1>
          <p className="text-[14px] text-muted-foreground">
            Please enter your new password
          </p>
        </div>
      </div>

      {/* The Sentinel Card */}
      <div className="w-full max-w-[400px] bg-card border border-border rounded-[16px] p-8 shadow-xs">
        
        <form noValidate onSubmit={handleUpdatePassword} className="space-y-4">
          <FormField
            id="password"
            label="New Password"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setInvalidFields((prev) => (prev.password ? { ...prev, password: false } : prev));
            }}
            required
            autoComplete="new-password"
            invalid={Boolean(invalidFields.password)}
            aria-describedby={invalidFields.password && error ? errorBannerId : undefined}
            className="space-y-1.5"
            labelClassName="font-sans text-[13px] font-medium normal-case tracking-normal text-foreground"
            inputClassName="h-[40px] px-3 bg-secondary border-border rounded-[8px] shadow-none focus:border-primary focus:ring-1 focus:ring-primary transition-all placeholder:text-muted-foreground"
          />
          <FormField
            id="confirmPassword"
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setInvalidFields((prev) =>
                prev.confirmPassword ? { ...prev, confirmPassword: false } : prev
              );
            }}
            required
            autoComplete="new-password"
            invalid={Boolean(invalidFields.confirmPassword)}
            aria-describedby={invalidFields.confirmPassword && error ? errorBannerId : undefined}
            className="space-y-1.5"
            labelClassName="font-sans text-[13px] font-medium normal-case tracking-normal text-foreground"
            inputClassName="h-[40px] px-3 bg-secondary border-border rounded-[8px] shadow-none focus:border-primary focus:ring-1 focus:ring-primary transition-all placeholder:text-muted-foreground"
          />

          {error && (
            <AlertBanner
              id={errorBannerId}
              variant="error"
              icon={null}
              className="block rounded-[8px] p-2.5 text-center text-[13px] font-medium"
            >
              {error}
            </AlertBanner>
          )}

          <button type="submit" disabled={loading} className="w-full mt-2 bg-primary hover:opacity-90 text-primary-foreground rounded-full h-[40px] text-[14px] font-medium transition-colors disabled:opacity-50 cursor-pointer shadow-xs">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>

      </div>
    </div>
  );
}
