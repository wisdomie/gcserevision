/** The game's name as a logo. Decorative: give the link around it an aria-label. */
export function Wordmark({ size = "md" }: { size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        // On very narrow phones the small wordmark stacks onto two lines (PAST / PAPER)
        // so the header still fits beside the sound, leaderboard and profile buttons
        className={`font-display font-black tracking-tight italic ${big ? "text-4xl sm:text-5xl" : "text-xl max-[359px]:w-min max-[359px]:text-base max-[359px]:leading-[0.95] max-[359px]:whitespace-normal"}`}
      >
        PAST PAPER
      </span>
      <span
        className={`bg-go text-go-foreground font-display rounded-md font-black ${big ? "px-2 py-0.5 text-base" : "hidden px-1.5 py-px text-[0.7rem] sm:inline"}`}
      >
        GCSE
      </span>
    </span>
  );
}
