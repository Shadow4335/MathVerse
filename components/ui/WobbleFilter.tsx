/** One global SVG filter; apply via filter:url(#wobble) to outline layers only, never text. */
export function WobbleFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="wobble" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="3" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" />
      </filter>
    </svg>
  );
}
