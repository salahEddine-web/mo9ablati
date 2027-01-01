import { Star } from "@/components/app/star";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <div className="flex items-center gap-4 py-2"><Star state="thinking" className="size-10" /><div className="shimmer h-8 w-52 rounded-xl" /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="shimmer h-56 rounded-[20px] md:col-span-2" />
        {[1, 2].map((i) => <div key={i} className="shimmer h-44 rounded-[20px]" />)}
      </div>
    </div>
  );
}
