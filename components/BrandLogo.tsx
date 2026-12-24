export function BrandLogo({
  compact = false,
  inverted = false,
}: {
  compact?: boolean;
  inverted?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/gaddesfoundation-mark.png"
        alt="Gaddes Foundation"
        className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-0.5 shadow-sm"
      />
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
