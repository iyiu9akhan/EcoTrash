'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { authClient } from '@/lib/auth-client';
import { signUpSchema, type SignUpValues } from '@/lib/form-schemas';

function resolveNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/dashboard';
  }
  return rawNext;
}

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const nextPath = resolveNextPath(rawNext);

  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: SignUpValues): Promise<void> {
    setServerError(null);

    const { error: signUpError } = await authClient.signUp.email({
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      callbackURL: `${window.location.origin}${nextPath}`,
    });

    if (signUpError) {
      setServerError(signUpError.message ?? 'Sign up failed');
      return;
    }

    router.push(nextPath);
    router.refresh();
  }

  const signInHref = rawNext
    ? `/sign-in?next=${encodeURIComponent(nextPath)}`
    : '/sign-in';

  return (
    <section className="card auth-card">
      <h1>Create an account</h1>
      <p className="muted">New accounts are always created with the CUSTOMER role.</p>
      <form className="form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <label>
          Name
          <input
            type="text"
            autoComplete="name"
            aria-invalid={errors.name ? true : undefined}
            {...form.register('name')}
          />
          {errors.name ? (
            <span className="error text-xs font-medium">{errors.name.message}</span>
          ) : null}
        </label>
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
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            {...form.register('password')}
          />
          {errors.password ? (
            <span className="error text-xs font-medium">{errors.password.message}</span>
          ) : null}
        </label>
        {serverError ? <p className="error">{serverError}</p> : null}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="muted">
        Already registered? <Link href={signInHref}>Sign in</Link>
      </p>
    </section>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <section className="card auth-card">
          <h1>Create an account</h1>
        </section>
      }
    >
      <SignUpForm />
    </Suspense>
  );
}
