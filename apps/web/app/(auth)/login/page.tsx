import Link from 'next/link';
import { loginAction } from '@/lib/actions';
import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/field';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">Welcome back. Enter your details to continue.</p>
      {error === 'link' && (
        <p className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">That link is invalid or has expired.</p>
      )}
      <ActionForm action={loginAction} submitLabel="Sign in" pendingLabel="Signing in…" className="mt-8 [&>button]:justify-self-stretch">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      </ActionForm>
      <p className="mt-6 text-sm text-muted-foreground">
        New here? <Link href="/register" className="font-medium text-primary hover:underline">Create an agency account</Link>
      </p>
    </>
  );
}
