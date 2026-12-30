export default function AdminLoading() {
  return (
    <div className="space-y-7" role="status" aria-label="Cargando sección">
      <div className="space-y-3">
        <div className="h-3 w-24 animate-pulse rounded-full bg-[#dce7f3]" />
        <div className="h-8 w-64 max-w-full animate-pulse rounded-xl bg-[#dce7f3]" />
        <div className="h-3 w-full max-w-[480px] animate-pulse rounded-full bg-[#e6eef7]" />
      </div>

      <div className="rounded-[24px] border border-line bg-white p-5 sm:p-6">
        <div className="h-5 w-40 animate-pulse rounded-lg bg-[#e6eef7]" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="h-10 animate-pulse rounded-xl bg-[#eef4fa]" />
          <div className="h-10 animate-pulse rounded-xl bg-[#eef4fa]" />
        </div>
        <div className="mt-5 h-10 w-32 animate-pulse rounded-full bg-[#dce7f3]" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-[22px] border border-line bg-white"
          />
        ))}
      </div>

      <span className="sr-only">Cargando datos del panel...</span>
    </div>
  );
}
