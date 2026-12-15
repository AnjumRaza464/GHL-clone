import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Building2 } from 'lucide-react';
import { getMe } from '@/lib/actions';
import { Logo } from '@/components/logo';
import { SidebarNav } from '@/components/shell/sidebar-nav';
import { LocationSwitcherWithModule } from '@/components/shell/current-module';
import { UserMenu } from '@/components/shell/user-menu';

/**
 * The sub-account app shell. Everything under /l/[locationId]/ renders inside it.
 * Access is enforced by the API; here we only hide what the user cannot open.
 */
export default async function LocationLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locationId: string }> }) {
  const { locationId } = await params;
  const me = await getMe();
  const location = me.locations.find((l) => l.id === locationId);
  if (!location) notFound();
  const agency = me.agencies.find((a) => a.id === location.agencyId);
  const canManageAgency = agency?.role === 'OWNER' || agency?.role === 'ADMIN';

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-4 bg-sidebar p-3 text-sidebar-foreground md:flex">
        <Logo className="px-2 pt-2 text-white" />
        <div className="grid gap-1 px-1">
          <span className="px-1 text-[11px] uppercase tracking-wider opacity-50">Sub-account</span>
          <LocationSwitcherWithModule locations={me.locations} currentId={locationId} />
        </div>
        <div className="-mx-1 flex-1 overflow-y-auto px-1">
          <SidebarNav locationId={locationId} />
        </div>
        {canManageAgency && agency && (
          <Link href={`/agency/${agency.id}`} className="flex items-center gap-3 rounded-md border border-white/10 px-3 py-2 text-sm hover:bg-sidebar-accent hover:text-white">
            <Building2 className="size-4 opacity-70" />
            <span className="truncate">Agency view</span>
          </Link>
        )}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-card/80 px-6 backdrop-blur">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{location.name}</div>
            <div className="truncate text-xs text-muted-foreground">{agency?.name}</div>
          </div>
          <UserMenu name={me.user.name} email={me.user.email} />
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
