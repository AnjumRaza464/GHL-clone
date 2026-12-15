import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function Field({ label, name, ...props }: { label: string; name: string } & React.ComponentProps<'input'>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} {...props} />
    </div>
  );
}

export function SelectField({ label, name, children, ...props }: { label: string; name: string } & React.ComponentProps<'select'>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        className="h-9 rounded-md border border-input bg-card px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
