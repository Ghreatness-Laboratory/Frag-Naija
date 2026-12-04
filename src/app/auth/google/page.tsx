'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return '/';
  }
  return value;
}

export default function GoogleAuthPage() {
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function startGoogleSignIn() {
      try {
        const nextParam = new URLSearchParams(window.location.search).get('next');
        const nextPath = safeNextPath(nextParam);
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

        const { data, error: signInError } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo,
            queryParams: { access_type: 'offline', prompt: 'consent' },
          },
        });

        if (!active) return;

        if (signInError || !data?.url) {
          const message = signInError?.message;
          setError(
            message && !/supabase/i.test(message)
              ? message
              : 'Unable to start Google sign-in. Please try again.'
          );
        }
      } catch (err) {
        if (!active) return;
        const message = err instanceof Error ? err.message : '';
        setError(
          message && !/supabase/i.test(message)
            ? message
            : 'Unable to start Google sign-in. Please try again.'
        );
      }
    }

    void startGoogleSignIn();
    return () => { active = false; };
  }, []);

  return (
    <div className="min-h-screen bg-fn-black flex items-center justify-center p-4">
      {error ? (
        <div className="w-full max-w-sm rounded-lg border border-fn-red/30 bg-fn-card p-6 text-center space-y-4">
          <p role="alert" className="text-sm font-semibold text-fn-red">{error}</p>
          <Link
            href="/login"
            className="inline-block rounded bg-fn-green px-4 py-2 text-xs font-bold uppercase tracking-widest text-fn-black hover:bg-fn-gdim"
          >
            Back to Login
          </Link>
        </div>
      ) : (
        <div className="text-fn-muted text-sm uppercase tracking-widest animate-pulse">
          Redirecting to Google...
        </div>
      )}
    </div>
  );
}
