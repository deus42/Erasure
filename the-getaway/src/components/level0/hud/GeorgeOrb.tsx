// The burner phone glyph (formerly George's orb). Component and class names stay for stable imports.
// Colours come from the owning lane's CSS through the george-orb__* classes.
const GeorgeOrb = ({ className }: { className?: string }) => (
  <svg className={`george-orb${className ? ` ${className}` : ''}`} viewBox="0 0 64 64" aria-hidden="true">
    <circle className="george-orb__disk" cx="32" cy="32" r="32" />
    <rect className="george-orb__ring" x="22" y="13" width="20" height="38" rx="4" strokeWidth="2.5" />
    <path className="george-orb__ticks" d="M29 18.5 H35 M28 45 H36" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export default GeorgeOrb;
