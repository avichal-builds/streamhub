'use client';

import { loginSchema, PASSWORD_MIN, registerSchema } from '@streamhub/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ApiError, signIn, signUp, useSession } from '@/lib/session';
import { BayScene } from './bay-scene';

type Field = 'displayName' | 'email' | 'password';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register';
  const router = useRouter();
  const signedIn = useSession((s) => s.status === 'user');
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);

  // Runs after a successful submit, and for people who were already signed in.
  useEffect(() => {
    if (signedIn) router.replace('/');
  }, [signedIn, router]);

  const showErrors = (next: Partial<Record<Field, string>>) => {
    setErrors(next);
    const first = (['displayName', 'email', 'password'] as const).find((name) => next[name]);
    if (first) form.current?.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = (registering ? registerSchema : loginSchema).safeParse(values);
    setProblem('');
    if (!parsed.success) {
      const found = parsed.error.issues.map((i) => [String(i.path[0]), i.message]);
      return showErrors(Object.fromEntries(found.reverse()));
    }
    setErrors({});
    setBusy(true);
    try {
      if (registering) await signUp(registerSchema.parse(values));
      else await signIn(loginSchema.parse(values));
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      if (error.code === 'EMAIL_TAKEN') showErrors({ email: error.message });
      else if (Object.keys(error.fields).length) showErrors(error.fields);
      else setProblem(error.message);
    } finally {
      setBusy(false);
    }
  }

  const field = (name: Field, label: string, type: string, autoComplete: string, hint?: string) => (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label htmlFor={name} className="font-medium">
          {label}
        </label>
        {name === 'password' && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-controls={name}
            className="-my-2 py-2 text-muted hover:text-text"
          >
            {visible ? 'Hide' : 'Show'} password
          </button>
        )}
      </div>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        autoCapitalize={name === 'displayName' ? 'words' : 'none'}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] || hint ? `${name}-note` : undefined}
        className="h-13 w-full rounded-lg border border-[#6b6878] bg-raised px-4 text-lg transition-[border-color,box-shadow] duration-200 focus:border-text focus:shadow-[0_0_0_4px_rgb(245_242_236/0.14)] focus:outline-none aria-invalid:border-coral"
      />
      {(errors[name] || hint) && (
        <p id={`${name}-note`} className={`mt-1.5 ${errors[name] ? 'text-coral' : 'text-muted'}`}>
          {errors[name] ?? hint}
        </p>
      )}
    </div>
  );

  return (
    <div className="relative lg:-mb-32 lg:flex lg:min-h-dvh lg:items-center">
      <BayScene
        time={registering ? 'sunset' : 'night'}
        className="h-[38dvh] min-h-56 w-full lg:absolute lg:inset-0 lg:h-full"
      />
      <div className="gutter relative -mt-14 pb-10 lg:mt-0 lg:w-[38rem] lg:py-12 lg:pl-[clamp(2rem,5vw,6rem)]">
        <div className="enter mx-auto w-full max-w-md lg:mx-0">
          <h1 className="display text-5xl">{registering ? 'Create your account' : 'Sign in'}</h1>
          {/* method=post keeps the password out of the address bar if JavaScript has not loaded. */}
          <form
            ref={form}
            method="post"
            noValidate
            onSubmit={submit}
            className="enter mt-8 space-y-5"
          >
            {registering && field('displayName', 'Name', 'text', 'name')}
            {field('email', 'Email', 'email', 'email')}
            {field(
              'password',
              'Password',
              visible ? 'text' : 'password',
              registering ? 'new-password' : 'current-password',
              registering ? `At least ${PASSWORD_MIN} characters` : undefined,
            )}
            {registering && (
              <p className="text-muted">
                By creating an account you agree to the{' '}
                <Link href="/privacy" className="underline underline-offset-4">
                  terms and privacy policy
                </Link>
                .
              </p>
            )}
            <p role="alert" className="text-coral empty:hidden">
              {problem}
            </p>
            <button
              type="submit"
              aria-disabled={busy}
              className="h-13 w-full rounded-full bg-text text-lg font-semibold text-ink transition-transform hover:bg-white active:scale-[0.98] aria-disabled:opacity-60"
            >
              {registering
                ? busy
                  ? 'Creating account…'
                  : 'Create account'
                : busy
                  ? 'Signing in…'
                  : 'Sign in'}
            </button>
          </form>
          <p className="mt-7 text-muted">
            {registering ? 'Already have an account?' : 'New to AviXstream?'}{' '}
            <Link
              href={registering ? '/login' : '/register'}
              className="font-semibold text-text underline underline-offset-4"
            >
              {registering ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
