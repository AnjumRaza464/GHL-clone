import { redirect } from 'next/navigation';
import { getMe, onboardingAction } from '@/lib/actions';
import { createSupabaseServer } from '@/lib/supabase/server';
import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/field';
import { Logo } from '@/components/logo';

export default async function OnboardingPage() {
  const me = await getMe();
  if (me.onboarded) redirect('/');
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  const meta = (data.user?.user_metadata ?? {}) as { name?: string; agencyName?: string };
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-md">
        <Logo className="mb-8 text-lg" />
        <h1 className="text-2xl font-semibold">Set up your agency</h1>
        <p className="mt-1 text-sm text-muted-foreground">One step left. We will create your agency and its first sub-account.</p>
        <ActionForm action={onboardingAction} submitLabel="Finish setup" pendingLabel="Setting up…" className="mt-8">
          <Field label="Your name" name="name" defaultValue={meta.name} required />
          <Field label="Agency name" name="agencyName" defaultValue={meta.agencyName} required />
        </ActionForm>
      </div>
    </main>
  );
}
