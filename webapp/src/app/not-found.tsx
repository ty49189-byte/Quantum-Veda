import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-32 px-6 text-center border border-white/10 bg-black min-h-[50vh]">
      <h2 className="text-9xl font-bold tracking-tighter text-white">404</h2>
      <p className="mt-4 text-xs uppercase tracking-[0.2em] text-orange-500 font-mono">
        Page Not Found
      </p>
      <p className="mt-6 text-lg text-gray-400 max-w-md mx-auto">
        The page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-10">
        <Link
          href="/"
          className="inline-block border border-white/20 bg-white/5 hover:bg-white hover:text-black transition-colors px-6 py-3 text-xs uppercase tracking-[0.2em] font-bold"
        >
          Return to Homepage
        </Link>
      </div>
    </div>
  );
}
