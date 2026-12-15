import { redirect } from 'next/navigation';

export default async function LocationIndex({ params }: { params: Promise<{ locationId: string }> }) {
  const { locationId } = await params;
  redirect(`/l/${locationId}/dashboard`);
}
