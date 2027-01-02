import { cn } from "@/lib/utils";

/** Halbtontreppe: Die beiden Töne des Intervalls sind hervorgehoben. */
export function IntervalSteps({
  semitones,
  down = false,
}: {
  semitones: number;
  down?: boolean;
}) {
  const steps = Array.from({ length: semitones + 1 }, (_, i) => i);
  return (
    <div className="flex h-[104px] items-end justify-center gap-1" aria-hidden>
      {steps.map((i) => {
        const first = i === (down ? semitones : 0);
        const second = i === (down ? 0 : semitones);
        return (
          <span
            key={i}
            className={cn(
              "flex w-5 items-start justify-center pt-0.5 text-xs font-extrabold",
              first || second ? "bg-primary text-ink" : "bg-rule/40",
            )}
            style={{ height: 24 + i * 6 }}
          >
            {semitones === 0 ? "1 2" : first ? "1" : second ? "2" : ""}
          </span>
        );
      })}
    </div>
  );
}
