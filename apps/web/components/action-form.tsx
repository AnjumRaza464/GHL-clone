'use client';
import { useActionState } from 'react';
import type { FormState } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/form-message';
import { cn } from '@/lib/utils';

/** A form wired to a Server Action, with pending state and error/success message. */
export function ActionForm({
  action, submitLabel, pendingLabel, children, className,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submitLabel: string;
  pendingLabel?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={cn('grid gap-4', className)}>
      {children}
      <FormMessage state={state} />
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? (pendingLabel ?? 'Saving…') : submitLabel}
      </Button>
    </form>
  );
}
