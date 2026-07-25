import type { Metadata } from 'next';
import { requireAdmin } from "@/lib/auth-utils"
import AdminSidebar from "@/components/admin/AdminSidebar"
import AdminHeader from "@/components/admin/AdminHeader"
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title:       'Administration',
  description: 'Espace administrateur du portfolio.',
  path:        '/admin',
  noIndex:     true,
});

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin()

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden">
      <AdminSidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <AdminHeader email={session.user.email ?? ""} />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
