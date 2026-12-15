import { LogOut } from 'lucide-react';
import { logoutAction } from '@/lib/actions';

export function UserMenu({ name, email }: { name: string; email: string }) {
  const initials = (name || email).split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <div className="text-sm font-medium leading-tight">{name || email}</div>
        <div className="text-xs text-muted-foreground">{email}</div>
      </div>
      <div className="grid size-8 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">{initials}</div>
      <form action={logoutAction}>
        <button type="submit" className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Sign out" title="Sign out">
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}
