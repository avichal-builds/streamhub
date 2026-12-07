'use client';

import Link from 'next/link';
import { useState } from 'react';
import { showToast } from '@/components/toast';
import { ApiError, restoreSession, signOut, useSession } from '@/lib/session';

const solid =
  'inline-flex h-12 items-center rounded-full bg-text px-6 font-semibold text-ink hover:bg-white';
const quiet =
  'inline-flex h-12 items-center rounded-full bg-raised px-6 font-semibold hover:bg-lifted disabled:opacity-60';

export function ProfileView() {
  const { status, user } = useSession();
  const [busy, setBusy] = useState(false);

  const leave = async () => {
    setBusy(true);
    try {
      await signOut();
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Could not sign out');
    } finally {
      setBusy(false);
    }
  };

  if (status === 'loading') return <div className="mt-8 h-32" aria-busy="true" />;

  if (status === 'offline') {
    return (
      <div className="mt-8">
        <p className="text-xl">Can’t reach your account right now.</p>
        <button type="button" className={`mt-6 ${quiet}`} onClick={() => void restoreSession()}>
          Try again
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mt-8">
        <p className="text-xl">You’re not signed in.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/login" className={solid}>
            Sign in
          </Link>
          <Link href="/register" className={quiet}>
            Create account
          </Link>
        </div>
      </div>
    );
  }

  const since = new Date(user.createdAt).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  return (
    <div className="mt-9">
      <div className="flex items-center gap-5">
        <span
          aria-hidden="true"
          className="grid size-20 shrink-0 place-items-center rounded-full bg-lifted text-4xl font-bold"
        >
          {[...user.displayName][0]?.toUpperCase()}
        </span>
        <div className="min-w-0">
          <h2 className="text-3xl font-bold break-words">{user.displayName}</h2>
          <p className="break-all text-muted">{user.email}</p>
          <p className="text-muted">Member since {since}</p>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/library" className={solid}>
          Open library
        </Link>
        <button type="button" className={quiet} disabled={busy} onClick={() => void leave()}>
          Sign out
        </button>
      </div>
    </div>
  );
}
