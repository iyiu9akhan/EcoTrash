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
import { signInSchema, type SignInValues } from '@/lib/form-schemas';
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

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const safeNext = resolveSafeNextPath(rawNext);

  const [serverError, setServerError] = useState<string | null>(null);
  const [isGooglePending, setIsGooglePending] = useState(false);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });
  const { isSubmitting } = form.formState;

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

    // The cookie is fresh, but a cached JWT may belong to a previous account.
    clearAccessToken();
    markSessionHint();
    const destination = safeNext ?? (await resolveRoleHome());
    router.push(destination);
    router.refresh();
  }

  async function handleGoogleSignIn(): Promise<void> {
    setServerError(null);
    setIsGooglePending(true);

    try {
      const { error: socialError } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${window.location.origin}${safeNext ?? POST_AUTH_CONTINUE_ROUTE}`,
      });

      if (socialError) {
        setServerError(socialError.message ?? 'Google sign in failed');
        setIsGooglePending(false);
      }
      // On success the browser navigates to Google, so the busy state stays.
    } catch {
      setServerError('Google sign in failed. Please try again.');
      setIsGooglePending(false);
    }
  }

  const signUpHref = safeNext
    ? `/sign-up?next=${encodeURIComponent(safeNext)}`
    : '/sign-up';

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in"
      description="Use your EcoTrash email and password, or continue with Google."
      footer={
        <p className="text-balance">
          No account yet?{' '}
          <Link
            href={signUpHref}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Create one
          </Link>
        </p>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-5">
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
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="current-password" {...field} />
                </FormControl>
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
            {isSubmitting ? (
              <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : null}
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </Form>

      <div className="my-5 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <span>or continue with</span>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full border-primary/25 bg-secondary/40 text-secondary-foreground hover:bg-secondary/60"
        onClick={() => void handleGoogleSignIn()}
        disabled={isGooglePending}
        aria-busy={isGooglePending}
      >
        {isGooglePending ? (
          <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          <GoogleIcon />
        )}
        {isGooglePending ? 'Opening Google…' : 'Continue with Google'}
      </Button>
    </AuthShell>
  );
}

function SignInFallback() {
  return (
    <div className="mx-auto grid w-full max-w-md gap-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm sm:p-8">
      <span className="sr-only">Loading sign in form…</span>
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-8 w-36" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="mt-4 h-10 w-full rounded-lg" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-11 w-full rounded-xl" />
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignInForm />
    </Suspense>
  );
}
