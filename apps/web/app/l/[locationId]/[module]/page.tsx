import { notFound } from 'next/navigation';
import { LOCATION_MODULES } from '@orbitly/shared';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DashboardModule } from './dashboard';
import { SettingsModule } from './settings';

/**
 * One route for every sidebar module. Later steps replace a placeholder by adding a real folder
 * (e.g. app/l/[locationId]/contacts/page.tsx), which takes priority over this dynamic segment.
 */
export default async function ModulePage({ params }: { params: Promise<{ locationId: string; module: string }> }) {
  const { locationId, module } = await params;
  const mod = LOCATION_MODULES.find((m) => m.key === module);
  if (!mod) notFound();
  if (module === 'dashboard') return <DashboardModule locationId={locationId} />;
  if (module === 'settings') return <SettingsModule locationId={locationId} />;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold">{mod.label}</h1>
      <Card className="mt-6">
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>Coming soon</CardTitle>
            <Badge variant="secondary">Roadmap step {mod.step}</Badge>
          </div>
          <CardDescription>This module is built in step {mod.step} of the roadmap. The navigation, access control and data scoping are already in place for it.</CardDescription>
        </CardHeader>
        <CardContent />
      </Card>
    </div>
  );
}
