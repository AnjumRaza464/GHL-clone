import type { FormState } from '@/lib/actions';

export function FormMessage({ state }: { state: FormState }) {
  if (state?.error) return <p role="alert" className="text-sm text-destructive">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-sm text-primary">{state.ok}</p>;
  return null;
}
