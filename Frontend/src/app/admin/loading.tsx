import StatCard from "@/components/admin/StatCard"

export default function AdminDashboardLoading() {
  return (
    <div className="max-w-6xl space-y-8">

      {/* Header skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="h-6 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-700" />
          <div className="h-4 w-52 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
      </div>

      {/* 4 StatCard skeletons */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard isLoading title="Projets"       value={0} icon="IconFolder"      iconBg="bg-violet-100"  iconColor="text-violet-600"  trend={{ value: 0, label: "", positive: true }} />
        <StatCard isLoading title="Chunks indexés" value={0} icon="IconDatabase"    iconBg="bg-blue-100"    iconColor="text-blue-600"    subtitle=" " />
        <StatCard isLoading title="Conversations"  value={0} icon="IconMessageDots" iconBg="bg-emerald-100" iconColor="text-emerald-600" trend={{ value: 0, label: "", positive: true }} />
        <StatCard isLoading title="Téléch. CV"     value={0} icon="IconDownload"    iconBg="bg-amber-100"   iconColor="text-amber-600"   subtitle=" " />
      </div>

      {/* Chart skeleton */}
      <div className="h-[260px] animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />

      {/* Bottom row skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="h-[320px] animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800 lg:col-span-3" />
        <div className="h-[320px] animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800 lg:col-span-2" />
      </div>
    </div>
  )
}
