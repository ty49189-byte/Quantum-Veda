export default function RootLoading() {
  return (
    <div className="w-full min-h-[60vh] flex flex-col justify-center items-center py-20 px-4">
      {/* Loading Shell */}
      <div className="relative w-full max-w-md p-6 bg-black border border-white/15 rounded-none">
        {/* 4 Corner L-Brackets */}
        <div className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[var(--color-plasma-orange)]" />
        <div className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[var(--color-plasma-orange)]" />

        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[var(--color-plasma-orange)]" />
            <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--color-plasma-orange)] font-bold">
              Quantum Veda
            </span>
          </div>
          <span className="text-[9px] font-mono uppercase tracking-widest text-white/40">
            Loading
          </span>
        </div>

        {/* Skeleton Lines */}
        <div className="space-y-3">
          <div className="h-4 bg-white/10 w-3/4 rounded-none" />
          <div className="h-3 bg-white/5 w-full rounded-none" />
          <div className="h-3 bg-white/5 w-5/6 rounded-none" />
        </div>

        {/* Scanning Beam */}
        <div className="mt-5 h-[2px] w-full bg-white/5 relative overflow-hidden">
          <div className="absolute top-0 left-0 h-full w-1/3 bg-[var(--color-plasma-orange)] animate-[shimmer_1.5s_infinite]" />
        </div>
      </div>
    </div>
  );
}
