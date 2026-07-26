import { AdminNav } from "@/components/admin/AdminNav";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl gap-0 px-0 sm:px-4 lg:gap-6 lg:px-6">
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-56 shrink-0 overflow-y-auto border-r border-border bg-surface/80 py-6 pr-3 lg:block">
        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wide text-moss">
          Admin
        </p>
        <AdminNav />
      </aside>
      <div className="min-w-0 flex-1 px-4 py-6 sm:px-2 lg:px-0">
        <div className="mb-4 overflow-x-auto pb-1 lg:hidden">
          <AdminNav compact />
        </div>
        {children}
      </div>
    </div>
  );
}
