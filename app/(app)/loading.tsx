export default function Loading() {
  return (
    <div className="space-y-3">
      <div className="skeleton h-7 w-56" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-[86px]" />)}
      </div>
      <div className="grid grid-cols-12 gap-3">
        <div className="skeleton col-span-8 h-[280px]" />
        <div className="skeleton col-span-4 h-[280px]" />
      </div>
    </div>
  );
}
