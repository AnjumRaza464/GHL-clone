import { LOCATION_MODULES } from '@orbitly/shared';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Location { id: string; name: string; timezone: string; role: string; createdAt: string }

export async function DashboardModule({ locationId }: { locationId: string }) {
  const location = await api<Location>(`/locations/${locationId}`);
  const upcoming = LOCATION_MODULES.filter((m) => !m.ready);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold">Welcome to {location.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Your role here: <span className="font-medium text-foreground">{location.role.toLowerCase()}</span> · Timezone {location.timezone}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[['Contacts', '—'], ['Open opportunities', '—'], ['Unread conversations', '—']].map(([label, value]) => (
          <Card key={label} className="gap-2 py-5">
            <CardHeader><CardDescription>{label}</CardDescription></CardHeader>
            <CardContent className="text-3xl font-semibold tabular-nums">{value}</CardContent>
          </Card>
        ))}
      </div>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>What is coming</CardTitle>
          <CardDescription>Modules are switched on as each roadmap step lands.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {upcoming.map((m) => (
            <Link key={m.key} href={`/l/${locationId}/${m.key}`} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm hover:bg-secondary">
              <span>{m.label}</span>
              <span className="text-xs text-muted-foreground">Step {m.step}</span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
