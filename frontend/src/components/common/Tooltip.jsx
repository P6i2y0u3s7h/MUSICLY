export function Tooltip({ label, children }) {
  return (
    <div className="group/tooltip relative inline-flex items-center">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-white/10 bg-[#242424] px-2 py-1 text-[11px] font-medium text-white shadow-lg group-hover/tooltip:block"
      >
        {label}
      </span>
    </div>
  );
}
