'use client';
import { useRouter } from 'next/navigation';
import type { MeLocation } from '@orbitly/shared';

/** Jumps between the sub-accounts this user can open, keeping the current module. */
export function LocationSwitcher({ locations, currentId, module }: { locations: MeLocation[]; currentId: string; module: string }) {
  const router = useRouter();
  return (
    <select
      aria-label="Switch sub-account"
      value={currentId}
      onChange={(e) => router.push(`/l/${e.target.value}/${module}`)}
      className="w-full truncate rounded-md border border-white/10 bg-sidebar-accent px-2 py-2 text-sm text-white outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary"
    >
      {locations.map((l) => (
        <option key={l.id} value={l.id} className="text-black">{l.name}</option>
      ))}
    </select>
  );
}
