import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">Not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">This page does not exist or you do not have access to it.</p>
        <Link href="/" className="mt-6 inline-block text-sm font-medium text-primary hover:underline">Go home</Link>
      </div>
    </main>
  );
}
