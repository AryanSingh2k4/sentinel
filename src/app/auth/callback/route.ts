import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { buildSafeRedirectUrl, resolveTrustedOrigin } from '@/lib/auth/redirect';

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const { searchParams } = requestUrl;
  const code = searchParams.get('code');
  const trustedOrigin = resolveTrustedOrigin(request, requestUrl);

  if (code) {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && user) {
      // Ensure operator record exists for OAuth signups
      const { data: operator } = await supabase
        .from('operators')
        .select('id')
        .eq('auth_user_id', user.id)
        .single();
      if (!operator) {
        await supabase.from('operators').insert({
          auth_user_id: user.id,
          email: user.email || 'oauth@sentinel.ai',
        });
      }

      const redirectUrl = buildSafeRedirectUrl(searchParams.get('next'), trustedOrigin);
      return NextResponse.redirect(redirectUrl);
    }
  }

  // return the user to an error page if auth fails
  return NextResponse.redirect(new URL('/login?error=OAuthFailed', trustedOrigin));
}
