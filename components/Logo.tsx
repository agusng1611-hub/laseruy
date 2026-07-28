export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-[1px] font-display font-bold tracking-tight ${className}`}>
      <span className="text-steel-100">LASER</span>
      <span className="relative text-laser">
        UY
        <svg
          viewBox="0 0 40 6"
          className="absolute -bottom-1 left-0 w-full h-1.5"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1="0" y1="3" x2="40" y2="3" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" />
        </svg>
      </span>
    </span>
  );
}
