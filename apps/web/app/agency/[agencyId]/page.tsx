import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { createLocationAction, getMe, inviteMemberAction } from '@/lib/actions';
import { ActionForm } from '@/components/action-form';
import { Field, SelectField } from '@/components/field';
import { Logo } from '@/components/logo';
import { UserMenu } from '@/components/shell/user-menu';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Agency { id: string; name: string; role: string }
interface Loc { id: string; name: string; timezone: string; _count: { members: number } }
interface Member {
  id: string; name: string; email: string;
  agencyMemberships: { role: string }[];
  locationMemberships: { role: string; locationId: string }[];
}

/** Agency view: every sub-account, the team, and invites. Agency OWNER/ADMIN only. */
export default async function AgencyPage({ params }: { params: Promise<{ agencyId: string }> }) {
  const { agencyId } = await params;
  const me = await getMe();
  let agency: Agency, locations: Loc[], members: Member[];
  try {
    [agency, locations, members] = await Promise.all([
      api<Agency>(`/agencies/${agencyId}`),
      api<Loc[]>(`/agencies/${agencyId}/locations`),
      api<Member[]>(`/agencies/${agencyId}/members`),
    ]);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }
  const locName = new Map(locations.map((l) => [l.id, l.name]));

  return (
    <div className="min-h-screen">
      <header className="flex h-14 items-center justify-between border-b bg-card px-6">
        <div className="flex items-center gap-4">
          <Logo />
          <span className="text-sm text-muted-foreground">/ {agency.name}</span>
        </div>
        <UserMenu name={me.user.name} email={me.user.email} />
      </header>
      <main className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[1fr_360px]">
        <section className="grid content-start gap-6">
          <div>
            <h1 className="text-2xl font-semibold">Sub-accounts</h1>
            <p className="text-sm text-muted-foreground">Each sub-account is one business you serve, with its own contacts, inbox and settings.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {locations.map((l) => (
              <Link key={l.id} href={`/l/${l.id}/dashboard`} className="group rounded-xl border bg-card p-4 shadow-sm transition hover:border-primary">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{l.name}</span>
                  <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{l.timezone} · {l._count.members} direct member{l._count.members === 1 ? '' : 's'}</div>
              </Link>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Team</CardTitle>
              <CardDescription>Agency admins see every sub-account. Others see only the ones they are added to.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {members.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <div className="text-sm font-medium">{m.name}</div>
                      <div className="text-xs text-muted-foreground">{m.email}</div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {m.agencyMemberships.map((a) => <Badge key="agency">Agency {a.role.toLowerCase()}</Badge>)}
                      {m.locationMemberships.map((lm) => (
                        <Badge key={lm.locationId} variant="outline">{locName.get(lm.locationId)} · {lm.role.toLowerCase()}</Badge>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>

        <aside className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>New sub-account</CardTitle>
            </CardHeader>
            <CardContent>
              <ActionForm action={createLocationAction.bind(null, agencyId)} submitLabel="Create sub-account" pendingLabel="Creating…">
                <Field label="Business name" name="name" required />
                <Field label="Timezone" name="timezone" placeholder="America/New_York" />
              </ActionForm>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Invite a teammate</CardTitle>
              <CardDescription>They get an email from Supabase Auth to set their password.</CardDescription>
            </CardHeader>
            <CardContent>
              <ActionForm action={inviteMemberAction.bind(null, agencyId)} submitLabel="Send invite" pendingLabel="Sending…">
                <Field label="Name" name="name" required />
                <Field label="Email" name="email" type="email" required />
                <SelectField label="Role" name="role" defaultValue="USER">
                  <option value="AGENCY_ADMIN">Agency admin (all sub-accounts)</option>
                  <option value="ADMIN">Sub-account admin</option>
                  <option value="USER">Sub-account user</option>
                </SelectField>
                <SelectField label="Sub-account" name="locationId">
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </SelectField>
              </ActionForm>
            </CardContent>
          </Card>
        </aside>
      </main>
    </div>
  );
}
