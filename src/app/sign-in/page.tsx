'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { authClient } from '@/lib/auth-client';
import { signInSchema, type SignInValues } from '@/lib/form-schemas';

function resolveNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/dashboard';
  }
  return rawNext;
}

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const nextPath = resolveNextPath(rawNext);

  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: SignInValues): Promise<void> {
    setServerError(null);

    const { error: signInError } = await authClient.signIn.email({
      email: values.email.trim(),
      password: values.password,
    });

    if (signInError) {
      setServerError(signInError.message ?? 'Sign in failed');
      return;
    }

    router.push(nextPath);
    router.refresh();
  }

  async function handleGoogleSignIn(): Promise<void> {
    setServerError(null);
    const { error: socialError } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: `${window.location.origin}${nextPath}`,
    });

    if (socialError) {
      setServerError(socialError.message ?? 'Google sign in failed');
    }
  }

  const signUpHref = rawNext
    ? `/sign-up?next=${encodeURIComponent(nextPath)}`
    : '/sign-up';

  return (
    <section className="card auth-card">
      <h1>Sign in</h1>
      <form className="form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            {...form.register('email')}
          />
          {errors.email ? (
            <span className="error text-xs font-medium">{errors.email.message}</span>
          ) : null}
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
            {...form.register('password')}
          />
          {errors.password ? (
            <span className="error text-xs font-medium">{errors.password.message}</span>
          ) : null}
        </label>
        {serverError ? <p className="error">{serverError}</p> : null}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="divider">or</div>

      <button className="secondary w-full" type="button" onClick={handleGoogleSignIn}>
        Continue with Google
      </button>

      <p className="muted">
        No account? <Link href={signUpHref}>Create one</Link>
      </p>
    </section>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <section className="card auth-card">
          <h1>Sign in</h1>
        </section>
      }
    >
      <SignInForm />
    </Suspense>
  );
}
