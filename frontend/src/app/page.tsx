import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900">Nova Stack</h1>
        <p className="mt-3 text-lg text-gray-500">
          Next.js 14 · NestJS · Prisma · PostgreSQL · Redis · Socket.io
        </p>
      </div>
      <div className="flex gap-4">
        <Link href="/login" className="btn-primary">Sign in</Link>
        <Link href="/register" className="btn-secondary">Create account</Link>
      </div>
    </main>
  );
}
