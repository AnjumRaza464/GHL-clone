'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3, Bot, CalendarDays, ClipboardList, CreditCard, Globe, KanbanSquare, LayoutDashboard,
  Megaphone, MessagesSquare, Settings, Star, Users, Workflow, type LucideIcon,
} from 'lucide-react';
import { LOCATION_MODULES } from '@orbitly/shared';
import { cn } from '@/lib/utils';

const ICONS: Record<string, LucideIcon> = {
  BarChart3, Bot, CalendarDays, ClipboardList, CreditCard, Globe, KanbanSquare, LayoutDashboard,
  Megaphone, MessagesSquare, Settings, Star, Users, Workflow,
};

export function SidebarNav({ locationId }: { locationId: string }) {
  const pathname = usePathname();
  return (
    <nav className="grid gap-0.5">
      {LOCATION_MODULES.map((m) => {
        const href = `/l/${locationId}/${m.key}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const Icon = ICONS[m.icon] ?? LayoutDashboard;
        return (
          <Link
            key={m.key}
            href={href}
            className={cn(
              'group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent hover:text-white',
              active && 'bg-sidebar-accent text-white',
            )}
          >
            <Icon className={cn('size-4 shrink-0 opacity-70', active && 'text-sidebar-primary opacity-100')} />
            <span className="flex-1 truncate">{m.label}</span>
            {!m.ready && <span className="text-[10px] uppercase tracking-wide opacity-40">soon</span>}
          </Link>
        );
      })}
    </nav>
  );
}
