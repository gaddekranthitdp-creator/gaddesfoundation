export function BrandLogo({
  compact = false,
  inverted = false,
}: {
  compact?: boolean;
  inverted?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-bold text-xs tracking-tight ${
          inverted
            ? "bg-[#F5B700] text-[#1F1410]"
            : "bg-[#B3261E] text-white"
        }`}
        aria-hidden="true"
      >
        GF
      </div>
      {!compact && (
        <span
          className={`text-base font-semibold tracking-tight ${
            inverted ? "text-white" : "text-[#1F1410]"
          }`}
        >
          Gaddes Foundation
        </span>
      )}
    </div>
  );
}
