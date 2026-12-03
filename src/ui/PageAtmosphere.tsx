// The quiet light behind a tournament page: a vignette and two glows in the theme's colours.

/** `secondary`: the colour of the lower glow, as a CSS value. */
export function PageAtmosphere({ secondary }: { secondary: string }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(ellipse at center, transparent 0%, transparent 40%, #000000 100%)' }} />
      <div className="absolute right-[-10%] top-[-20%] h-[60vw] w-[60vw] rounded-full bg-[var(--tournament-primary)] opacity-[0.04] blur-[200px]" />
      <div className="absolute bottom-[-20%] left-[-10%] h-[40vw] w-[40vw] rounded-full opacity-[0.03] blur-[150px]" style={{ background: secondary }} />
    </div>
  );
}
