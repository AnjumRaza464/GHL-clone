import Link from 'next/link';
import { registerAction } from '@/lib/actions';
import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/field';

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Create your agency</h1>
      <p className="mt-1 text-sm text-muted-foreground">You will be the owner. We set up your first sub-account for you.</p>
      <ActionForm action={registerAction} submitLabel="Create account" pendingLabel="Creating…" className="mt-8 [&>button]:justify-self-stretch">
        <Field label="Your name" name="name" autoComplete="name" required />
        <Field label="Agency name" name="agencyName" required />
        <Field label="Work email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" minLength={8} autoComplete="new-password" required />
      </ActionForm>
      <p className="mt-6 text-sm text-muted-foreground">
        Already have an account? <Link href="/login" className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </>
  );
}
