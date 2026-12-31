export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      {[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-[14px] bg-muted" />)}
    </div>
  );
}
