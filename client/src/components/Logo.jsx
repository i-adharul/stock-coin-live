// Amber circle with a pulse line, the same mark as the landing page and the favicon.
export default function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
      <span className="w-8 h-8 rounded-full bg-primary/15 border border-primary/40 text-primary grid place-items-center">
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      </span>
      <span className="hidden sm:inline">Stock &amp; Coin Live</span>
    </span>
  );
}
