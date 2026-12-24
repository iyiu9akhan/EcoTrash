'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Skeleton } from '@/components/ui/skeleton';
import { clearAccessToken, getCurrentUser } from '@/lib/api-client';
import { authClient } from '@/lib/auth-client';
import { signUpSchema, type SignUpValues } from '@/lib/form-schemas';
import { normalizeBangladeshPhone } from '@/lib/phone';
import {
  POST_AUTH_CONTINUE_ROUTE,
  homeRouteForRole,
  resolveSafeNextPath,
} from '@/lib/role-routes';
import { markSessionHint } from '@/lib/session-hint';

/** Server-verified role home; falls back to the shared dashboard. */
async function resolveRoleHome(): Promise<string> {
  try {
    const { user } = await getCurrentUser();
    return homeRouteForRole(user.role);
  } catch {
    return homeRouteForRole(null);
  }
}

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const safeNext = resolveSafeNextPath(rawNext);

  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', phone: '', password: '' },
  });
  const { isSubmitting } = form.formState;

  async function onSubmit(values: SignUpValues): Promise<void> {
    setServerError(null);

    const { error: signUpError } = await authClient.signUp.email({
      name: values.name.trim(),
      email: values.email.trim(),
      phone: normalizeBangladeshPhone(values.phone),
      password: values.password,
      callbackURL: `${window.location.origin}${safeNext ?? POST_AUTH_CONTINUE_ROUTE}`,
    });

    if (signUpError) {
      setServerError(signUpError.message ?? 'Sign up failed');
      return;
    }

    clearAccessToken();
    markSessionHint();
    const destination = safeNext ?? (await resolveRoleHome());
    router.push(destination);
    router.refresh();
  }

  const signInHref = safeNext
    ? `/sign-in?next=${encodeURIComponent(safeNext)}`
    : '/sign-in';

  return (
    <AuthShell
      eyebrow="Join EcoTrash"
      title="Create an account"
      description="New accounts start as CUSTOMER accounts and can request pickups across Dhaka right away."
      footer={
        <p className="text-balance">
          Already registered?{' '}
          <Link
            href={signInHref}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-5">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full name</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@example.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="01XXXXXXXXX"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" {...field} />
                </FormControl>
                <FormDescription>
                  At least 8 characters. Use a unique password you do not reuse elsewhere.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {serverError ? (
            <p
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm font-medium break-words text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0">{serverError}</span>
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
      </Form>
    </AuthShell>
  );
}

function SignUpFallback() {
  return (
    <div className="mx-auto grid w-full max-w-md gap-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm sm:p-8">
      <span className="sr-only">Loading sign up form…</span>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="mt-4 h-10 w-full rounded-lg" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-11 w-full rounded-xl" />
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<SignUpFallback />}>
      <SignUpForm />
    </Suspense>
  );
}
