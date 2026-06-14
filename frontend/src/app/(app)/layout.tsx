import { RealtimeSocketBridge } from '@/shared/components/RealtimeSocketBridge';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <RealtimeSocketBridge />
      <aside className="w-64 shrink-0 border-r border-gray-200 bg-white px-4 py-6">
        <nav className="space-y-1">
          <a href="/dashboard" className="block rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100">
            Dashboard
          </a>
          <a href="/profile" className="block rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100">
            Profile
          </a>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto p-8">{children}</main>
    </div>
  );
}
