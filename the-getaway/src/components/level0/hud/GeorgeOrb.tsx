// George's orb from the v9 mock-up (frames/v9/ui-mockup-v9.html, class "orb").
// Colours come from the owning lane's CSS through the george-orb__* classes.
const GeorgeOrb = ({ className }: { className?: string }) => (
  <svg className={`george-orb${className ? ` ${className}` : ''}`} viewBox="0 0 64 64" aria-hidden="true">
    <circle className="george-orb__disk" cx="32" cy="32" r="32" />
    <path className="george-orb__facet" d="M32 16 L46 24 L32 32 L18 24 Z" />
    <circle className="george-orb__ring" cx="32" cy="32" r="10" strokeWidth="2.5" />
    <circle className="george-orb__ring" cx="32" cy="32" r="6" strokeWidth="1.5" />
    <path className="george-orb__ticks" d="M32 22 V26 M32 38 V42 M22 32 H26 M38 32 H42" strokeWidth="2" strokeLinecap="round" />
    <circle className="george-orb__core" cx="32" cy="32" r="2" />
  </svg>
);

export default GeorgeOrb;
