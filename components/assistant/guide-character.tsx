/**
 * "Nord" — the store's trail guide. Flat SVG in brand colours; idle blink + wave are CSS
 * animations (globals.css, disabled for prefers-reduced-motion). `happy` = after a choice.
 */
export function GuideCharacter({ happy, bust, className }: { happy: boolean; bust?: boolean; className?: string }) {
  return (
    <svg viewBox={bust ? "92 36 136 136" : "0 0 320 420"} className={className} aria-hidden="true">
      {/* ground shadow */}
      <ellipse cx="160" cy="404" rx="110" ry="12" fill="#061619" opacity="0.45" />
      {/* fishing rod over the shoulder */}
      <line x1="70" y1="330" x2="300" y2="40" stroke="#EEF6F4" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <path d="M300 40 Q 312 120 296 200" fill="none" stroke="#B9ECE6" strokeWidth="1.2" opacity="0.7" />
      <circle cx="120" cy="268" r="9" fill="#94A8A6" stroke="#061619" strokeWidth="3" />
      {/* legs */}
      <rect x="112" y="320" width="38" height="78" rx="14" fill="#0C2A30" />
      <rect x="170" y="320" width="38" height="78" rx="14" fill="#0C2A30" />
      <rect x="104" y="384" width="52" height="18" rx="9" fill="#061619" />
      <rect x="164" y="384" width="52" height="18" rx="9" fill="#061619" />
      {/* backpack */}
      <rect x="196" y="178" width="70" height="120" rx="22" fill="#FF6B4A" />
      <rect x="208" y="230" width="46" height="40" rx="10" fill="#d9553a" />
      {/* body / jacket */}
      <path d="M96 200 Q 160 160 224 200 L 236 330 Q 160 350 84 330 Z" fill="#145A5E" />
      <line x1="160" y1="192" x2="160" y2="336" stroke="#6FD3C8" strokeWidth="3" strokeDasharray="5 5" />
      <rect x="116" y="270" width="30" height="22" rx="6" fill="#0C2A30" opacity="0.6" />
      <rect x="174" y="270" width="30" height="22" rx="6" fill="#0C2A30" opacity="0.6" />
      {/* resting arm (holds rod) */}
      <path d="M100 210 Q 74 260 96 300" fill="none" stroke="#145A5E" strokeWidth="26" strokeLinecap="round" />
      <circle cx="98" cy="302" r="14" fill="#E8C4A0" />
      {/* waving arm */}
      <g className="guide-wave">
        <path d="M222 212 Q 262 186 270 140" fill="none" stroke="#145A5E" strokeWidth="26" strokeLinecap="round" />
        <circle cx="271" cy="128" r="15" fill="#E8C4A0" />
      </g>
      {/* collar */}
      <path d="M126 186 Q 160 206 194 186 L 190 172 Q 160 186 130 172 Z" fill="#6FD3C8" />
      {/* head */}
      <circle cx="160" cy="128" r="50" fill="#E8C4A0" />
      {/* beard */}
      <path d="M114 134 Q 118 192 160 196 Q 202 192 206 134 Q 186 160 160 158 Q 134 160 114 134 Z" fill="#8A5A3C" />
      {/* mouth */}
      {happy ? (
        <path d="M142 160 Q 160 178 178 160 Z" fill="#061619" />
      ) : (
        <path d="M146 162 Q 160 170 174 162" fill="none" stroke="#061619" strokeWidth="4" strokeLinecap="round" />
      )}
      {/* nose + cheeks */}
      <ellipse cx="160" cy="140" rx="8" ry="6" fill="#d9a882" />
      <circle cx="128" cy="142" r="7" fill="#FF6B4A" opacity="0.25" />
      <circle cx="192" cy="142" r="7" fill="#FF6B4A" opacity="0.25" />
      {/* eyes */}
      <g className="guide-blink">
        {happy ? (
          <>
            <path d="M134 124 Q 142 116 150 124" fill="none" stroke="#061619" strokeWidth="4" strokeLinecap="round" />
            <path d="M170 124 Q 178 116 186 124" fill="none" stroke="#061619" strokeWidth="4" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="142" cy="122" rx="6" ry="7" fill="#061619" />
            <ellipse cx="178" cy="122" rx="6" ry="7" fill="#061619" />
          </>
        )}
      </g>
      {/* beanie */}
      <path d="M106 112 Q 108 58 160 56 Q 212 58 214 112 Z" fill="#6FD3C8" />
      <rect x="102" y="100" width="116" height="22" rx="11" fill="#B9ECE6" />
      <circle cx="160" cy="52" r="13" fill="#EEF6F4" />
    </svg>
  );
}
