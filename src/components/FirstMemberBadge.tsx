// Titre spécial « premier membre de Memorabilius » : médaillon aux couleurs des Knicks (bleu royal, orange, argent) avec couronne et un 1 façon maillot.
export default function FirstMemberBadge({ label, small = false }: { label: string; small?: boolean }) {
  return (
    <span className={'first-member' + (small ? ' sm' : '')} data-label={label} tabIndex={0} role="img" aria-label={label}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="fm-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".4" stopColor="#c9ccd1" /><stop offset=".75" stopColor="#868b92" /><stop offset="1" stopColor="#e9ebee" /></linearGradient>
          <linearGradient id="fm-orange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffb25e" /><stop offset=".5" stopColor="#f58426" /><stop offset="1" stopColor="#b9530a" /></linearGradient>
          <radialGradient id="fm-blue" cx=".5" cy=".2" r=".95"><stop offset="0" stopColor="#3b9be0" /><stop offset=".5" stopColor="#006bb6" /><stop offset="1" stopColor="#00315f" /></radialGradient>
          <clipPath id="fm-disc"><circle cx="32" cy="32" r="25.6" /></clipPath>
          <clipPath id="fm-clip"><circle cx="32" cy="32" r="30" /></clipPath>
        </defs>
        <circle cx="32" cy="32" r="31" fill="url(#fm-silver)" stroke="#4d5359" strokeWidth=".9" />
        <circle cx="32" cy="32" r="27.6" fill="url(#fm-orange)" stroke="#8a3f05" strokeWidth=".6" />
        <circle cx="32" cy="32" r="25.6" fill="url(#fm-blue)" />
        <g clipPath="url(#fm-disc)" fill="none" stroke="#f58426" strokeOpacity=".4" strokeWidth="1.3">
          <path d="M32 4v56M4 32h56" />
          <path d="M14 8c8 7 8 41 0 48M50 8c-8 7-8 41 0 48" />
        </g>
        <circle cx="32" cy="32" r="25.6" fill="none" stroke="#002a52" strokeWidth=".9" />
        <g transform="translate(18 10.5)">
          <path d="M3 19 1.6 7.2l6.6 5.2L14 2.6l5.8 9.8 6.6-5.2L25 19z" fill="url(#fm-orange)" stroke="#fff" strokeWidth="1.1" strokeLinejoin="round" />
          <rect x="3" y="19.8" width="22" height="2.4" rx="1.2" fill="url(#fm-orange)" stroke="#fff" strokeWidth=".9" />
          <circle cx="14" cy="2.6" r="1.7" fill="#fff" /><circle cx="1.8" cy="7" r="1.4" fill="#fff" /><circle cx="26.2" cy="7" r="1.4" fill="#fff" />
        </g>
        <text x="32" y="51" textAnchor="middle" fontSize="22" fontWeight="900" fontFamily='"Bebas Neue", Inter, sans-serif' fill="#fff" stroke="#f58426" strokeWidth="1.4" paintOrder="stroke" strokeLinejoin="round">1</text>
        <g clipPath="url(#fm-clip)"><rect className="fm-glint" x="-24" y="-6" width="12" height="76" fill="#fff" opacity=".4" /></g>
      </svg>
    </span>
  )
}
