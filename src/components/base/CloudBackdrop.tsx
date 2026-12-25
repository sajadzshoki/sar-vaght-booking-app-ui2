const puff = "absolute rounded-full bg-gradient-cloud";

/**
 * Soft cloud bank behind the hero illustration: a few shaded spheres, masked so they
 * fade into the page background. Decorative and static (no blur, no animation).
 */
export function CloudBackdrop() {
  return (
    <div aria-hidden="true" className="mask-cloud pointer-events-none absolute -inset-y-8 -end-14 -start-4 -z-10">
      <span className={`${puff} start-0 top-0 size-36`} />
      <span className={`${puff} end-8 top-8 size-24`} />
      <span className={`${puff} start-16 top-14 size-28`} />
      <span className={`${puff} bottom-2 start-2 size-32`} />
      <span className={`${puff} bottom-6 end-2 size-24`} />
    </div>
  );
}
