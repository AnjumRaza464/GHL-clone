'use client';
import { useSelectedLayoutSegment } from 'next/navigation';
import type { MeLocation } from '@orbitly/shared';
import { LocationSwitcher } from './location-switcher';

export function LocationSwitcherWithModule(props: { locations: MeLocation[]; currentId: string }) {
  const segment = useSelectedLayoutSegment() ?? 'dashboard';
  return <LocationSwitcher {...props} module={segment} />;
}
