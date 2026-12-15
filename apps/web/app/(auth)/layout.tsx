import { Logo } from '@/components/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Logo className="mb-10 text-lg" />
          {children}
        </div>
      </section>
      <aside className="hidden flex-col justify-end bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <p className="max-w-md text-2xl font-medium leading-snug text-white">
          Run every client from one place: contacts, conversations, pipelines, bookings and automations.
        </p>
        <p className="mt-4 text-sm opacity-70">Built for agencies and the businesses they serve.</p>
      </aside>
    </main>
  );
}
