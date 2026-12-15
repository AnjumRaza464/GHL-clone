import { redirect } from 'next/navigation';
import { getMe } from '@/lib/actions';

/** Sends a signed-in user to onboarding, their first sub-account, or the agency view. */
export default async function Home() {
  const me = await getMe();
  if (!me.onboarded) redirect('/onboarding');
  if (me.locations[0]) redirect(`/l/${me.locations[0].id}/dashboard`);
  const agency = me.agencies.find((a) => a.role === 'OWNER' || a.role === 'ADMIN');
  if (agency) redirect(`/agency/${agency.id}`);
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <p className="text-muted-foreground">Your account has no sub-accounts yet. Ask your agency admin for access.</p>
    </main>
  );
}
