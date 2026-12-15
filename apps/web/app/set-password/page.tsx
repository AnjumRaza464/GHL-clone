import { setPasswordAction } from '@/lib/actions';
import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/field';
import { Logo } from '@/components/logo';

export default function SetPasswordPage() {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-md">
        <Logo className="mb-8 text-lg" />
        <h1 className="text-2xl font-semibold">Choose a password</h1>
        <p className="mt-1 text-sm text-muted-foreground">You will use it with your email to sign in from now on.</p>
        <ActionForm action={setPasswordAction} submitLabel="Save password" className="mt-8">
          <Field label="New password" name="password" type="password" minLength={8} autoComplete="new-password" required />
        </ActionForm>
      </div>
    </main>
  );
}
