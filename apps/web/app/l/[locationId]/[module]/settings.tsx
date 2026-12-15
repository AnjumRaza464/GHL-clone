import { api } from '@/lib/api';
import { updateLocationAction } from '@/lib/actions';
import { ActionForm } from '@/components/action-form';
import { Field } from '@/components/field';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Location { id: string; name: string; timezone: string; phone: string | null; website: string | null; role: string }
interface Activity { id: string; action: string; createdAt: string }

export async function SettingsModule({ locationId }: { locationId: string }) {
  const location = await api<Location>(`/locations/${locationId}`);
  const isAdmin = location.role === 'ADMIN';
  const activity = isAdmin ? await api<Activity[]>(`/locations/${locationId}/activity`) : [];
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Card>
        <CardHeader>
          <CardTitle>Business profile</CardTitle>
          <CardDescription>{isAdmin ? 'Details for this sub-account.' : 'Only admins can change these details.'}</CardDescription>
        </CardHeader>
        <CardContent>
          <ActionForm action={updateLocationAction.bind(null, locationId)} submitLabel="Save changes">
            <fieldset disabled={!isAdmin} className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name" name="name" defaultValue={location.name} required />
              <Field label="Timezone" name="timezone" defaultValue={location.timezone} placeholder="America/New_York" />
              <Field label="Phone" name="phone" defaultValue={location.phone ?? ''} />
              <Field label="Website" name="website" type="url" defaultValue={location.website ?? ''} placeholder="https://" />
            </fieldset>
          </ActionForm>
        </CardContent>
      </Card>
      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Audit trail for this sub-account.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {activity.map((a) => (
                <li key={a.id} className="flex justify-between py-2">
                  <span className="font-mono text-xs">{a.action}</span>
                  <time className="text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</time>
                </li>
              ))}
              {activity.length === 0 && <li className="py-2 text-muted-foreground">No activity yet.</li>}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
