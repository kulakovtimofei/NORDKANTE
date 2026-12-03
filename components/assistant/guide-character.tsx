/**
 * "Nord" — the store's trail guide. Flat-but-detailed SVG in brand colours (shading = darker
 * tints of the same palette); idle blink + wave are CSS animations (globals.css, disabled for
 * prefers-reduced-motion). `happy` = after a choice. `bust` crops to the head for small avatars.
 */
const SKIN = "#E8C4A0";
const SKIN_SHADE = "#D3A47E";
const BEARD = "#8A5A3C";
const BEARD_DARK = "#6E452C";
const INK = "#061619";

export function GuideCharacter({ happy, bust, className }: { happy: boolean; bust?: boolean; className?: string }) {
  return (
    <svg viewBox={bust ? "92 36 136 136" : "0 0 320 420"} className={className} aria-hidden="true">
      {/* ground shadow */}
      <ellipse cx="160" cy="404" rx="118" ry="12" fill={INK} opacity="0.45" />

      {/* fishing rod over the shoulder: blank, guides, reel, line + lure */}
      <line x1="70" y1="330" x2="300" y2="40" stroke="#EEF6F4" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
      <line x1="70" y1="330" x2="104" y2="287" stroke="#2B2F30" strokeWidth="7" strokeLinecap="round" />
      {[[176, 196], [222, 138], [262, 88]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" fill="none" stroke="#B9ECE6" strokeWidth="1.5" />
      ))}
      <path d="M300 40 Q 314 120 298 206" fill="none" stroke="#B9ECE6" strokeWidth="1.2" opacity="0.75" />
      <path d="M292 206 l6 -4 l6 4 l-6 16 Z" fill="#FF6B4A" />
      <circle cx="298" cy="224" r="2" fill="#EEF6F4" />
      <g>
        <circle cx="120" cy="268" r="11" fill="#94A8A6" stroke={INK} strokeWidth="3" />
        <circle cx="120" cy="268" r="4" fill="#EEF6F4" />
        <line x1="120" y1="268" x2="132" y2="278" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* legs: trousers with knee patches, boots with laces */}
      <rect x="112" y="320" width="38" height="78" rx="14" fill="#0C2A30" />
      <rect x="170" y="320" width="38" height="78" rx="14" fill="#0C2A30" />
      <rect x="118" y="346" width="26" height="18" rx="6" fill="#145A5E" opacity="0.7" />
      <rect x="176" y="346" width="26" height="18" rx="6" fill="#145A5E" opacity="0.7" />
      <path d="M104 392 Q 104 378 122 378 L 150 378 Q 156 384 156 392 L 156 402 L 104 402 Z" fill="#2B2F30" />
      <path d="M164 392 Q 164 378 182 378 L 210 378 Q 216 384 216 392 L 216 402 L 164 402 Z" fill="#2B2F30" />
      <rect x="104" y="398" width="52" height="5" rx="2" fill={INK} />
      <rect x="164" y="398" width="52" height="5" rx="2" fill={INK} />
      {[0, 6, 12].map((d) => (
        <g key={d} stroke="#FF6B4A" strokeWidth="1.5">
          <line x1={124} y1={382 + d / 2} x2={136} y2={382 + d / 2} />
          <line x1={184} y1={382 + d / 2} x2={196} y2={382 + d / 2} />
        </g>
      ))}

      {/* backpack: body, lid, side pocket, bedroll on top */}
      <rect x="196" y="178" width="70" height="120" rx="22" fill="#FF6B4A" />
      <rect x="244" y="190" width="22" height="96" rx="11" fill="#d9553a" />
      <rect x="208" y="230" width="46" height="40" rx="10" fill="#d9553a" />
      <line x1="212" y1="238" x2="250" y2="238" stroke="#FFB8A6" strokeWidth="2" strokeDasharray="3 3" />
      <rect x="200" y="160" width="62" height="24" rx="12" fill="#6FD3C8" />
      <line x1="214" y1="160" x2="214" y2="184" stroke="#145A5E" strokeWidth="3" />
      <line x1="248" y1="160" x2="248" y2="184" stroke="#145A5E" strokeWidth="3" />

      {/* body / jacket with shaded side, zip, pockets, chest logo */}
      <path d="M96 200 Q 160 160 224 200 L 236 330 Q 160 350 84 330 Z" fill="#145A5E" />
      <path d="M190 182 Q 214 190 224 200 L 236 330 Q 214 338 196 341 Z" fill="#0F4A4E" />
      <path d="M84 318 Q 160 338 236 318 L 236 330 Q 160 350 84 330 Z" fill="#0C3E42" />
      <line x1="160" y1="192" x2="160" y2="336" stroke="#6FD3C8" strokeWidth="3" strokeDasharray="5 5" />
      <rect x="156" y="204" width="8" height="14" rx="3" fill="#EEF6F4" />
      <rect x="114" y="268" width="34" height="26" rx="6" fill="#0C2A30" opacity="0.6" />
      <rect x="172" y="268" width="34" height="26" rx="6" fill="#0C2A30" opacity="0.6" />
      <path d="M114 268 h34 v8 h-34 Z" fill="#0C2A30" opacity="0.5" />
      <path d="M172 268 h34 v8 h-34 Z" fill="#0C2A30" opacity="0.5" />
      {/* chest logo: tiny pike silhouette */}
      <path d="M176 226 q 10 -7 22 0 q -10 7 -22 0 Z M198 226 l6 -4 v8 Z" fill="#6FD3C8" />
      {/* backpack shoulder strap across the chest */}
      <path d="M212 192 Q 196 240 204 300" fill="none" stroke="#d9553a" strokeWidth="9" strokeLinecap="round" />
      <rect x="194" y="238" width="16" height="6" rx="2" fill="#2B2F30" />

      {/* resting arm (holds rod), glove */}
      <path d="M100 210 Q 74 260 96 300" fill="none" stroke="#145A5E" strokeWidth="26" strokeLinecap="round" />
      <path d="M90 220 Q 76 260 92 292" fill="none" stroke="#0F4A4E" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
      <circle cx="98" cy="302" r="14" fill="#2B2F30" />
      <rect x="86" y="288" width="24" height="6" rx="3" fill="#6FD3C8" />

      {/* waving arm */}
      <g className="guide-wave">
        <path d="M222 212 Q 262 186 270 140" fill="none" stroke="#145A5E" strokeWidth="26" strokeLinecap="round" />
        <rect x="258" y="138" width="26" height="6" rx="3" fill="#6FD3C8" transform="rotate(-12 271 141)" />
        <circle cx="271" cy="126" r="15" fill={SKIN} />
        <path d="M262 116 q 2 -10 6 -2 M270 112 q 2 -10 6 -1 M278 116 q 3 -8 5 1" fill="none" stroke={SKIN_SHADE} strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* collar + neck gaiter */}
      <path d="M124 188 Q 160 210 196 188 L 192 170 Q 160 186 128 170 Z" fill="#6FD3C8" />
      <path d="M130 182 Q 160 198 190 182" fill="none" stroke="#B9ECE6" strokeWidth="2" />

      {/* ears */}
      <ellipse cx="110" cy="132" rx="8" ry="11" fill={SKIN_SHADE} />
      <ellipse cx="210" cy="132" rx="8" ry="11" fill={SKIN_SHADE} />
      {/* head */}
      <circle cx="160" cy="128" r="50" fill={SKIN} />
      {/* beard with darker strands + moustache */}
      <path d="M114 134 Q 118 194 160 198 Q 202 194 206 134 Q 186 160 160 158 Q 134 160 114 134 Z" fill={BEARD} />
      <g stroke={BEARD_DARK} strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.8">
        <path d="M128 162 q 4 12 10 18" />
        <path d="M146 172 q 2 10 6 16" />
        <path d="M174 172 q -2 10 -6 16" />
        <path d="M192 162 q -4 12 -10 18" />
      </g>
      <path d="M140 156 Q 150 148 160 154 Q 170 148 180 156 Q 170 162 160 158 Q 150 162 140 156 Z" fill={BEARD_DARK} />
      {/* mouth */}
      {happy ? (
        <path d="M144 162 Q 160 180 176 162 Z" fill={INK} />
      ) : (
        <path d="M148 164 Q 160 171 172 164" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      )}
      {/* nose + cheeks */}
      <ellipse cx="160" cy="140" rx="8" ry="6" fill={SKIN_SHADE} />
      <circle cx="128" cy="142" r="7" fill="#FF6B4A" opacity="0.25" />
      <circle cx="192" cy="142" r="7" fill="#FF6B4A" opacity="0.25" />
      {/* eyebrows */}
      <path d="M132 110 Q 142 104 152 109" fill="none" stroke={BEARD_DARK} strokeWidth="4" strokeLinecap="round" />
      <path d="M168 109 Q 178 104 188 110" fill="none" stroke={BEARD_DARK} strokeWidth="4" strokeLinecap="round" />
      {/* eyes with highlights */}
      <g className="guide-blink">
        {happy ? (
          <>
            <path d="M134 124 Q 142 116 150 124" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <path d="M170 124 Q 178 116 186 124" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="142" cy="122" rx="6" ry="7" fill={INK} />
            <ellipse cx="178" cy="122" rx="6" ry="7" fill={INK} />
            <circle cx="144" cy="119" r="2" fill="#EEF6F4" />
            <circle cx="180" cy="119" r="2" fill="#EEF6F4" />
          </>
        )}
      </g>
      {/* beanie: knit ribs, cuff, logo patch, pompom */}
      <path d="M106 112 Q 108 58 160 56 Q 212 58 214 112 Z" fill="#6FD3C8" />
      <g stroke="#4FB8AD" strokeWidth="2" opacity="0.7">
        {[128, 144, 160, 176, 192].map((x) => (
          <path key={x} d={`M${x} 104 Q ${x + (x - 160) * 0.15} 80 ${x + (x - 160) * 0.05} 62`} fill="none" />
        ))}
      </g>
      <rect x="102" y="100" width="116" height="22" rx="11" fill="#B9ECE6" />
      <g stroke="#8FD8CF" strokeWidth="2">
        {[116, 128, 140, 180, 192, 204].map((x) => (
          <line key={x} x1={x} y1="103" x2={x} y2="119" />
        ))}
      </g>
      <rect x="148" y="102" width="24" height="18" rx="4" fill="#FF6B4A" />
      <path d="M152 111 q 6 -4 12 0 q -6 4 -12 0 Z M164 111 l4 -3 v6 Z" fill="#EEF6F4" />
      <circle cx="160" cy="52" r="13" fill="#EEF6F4" />
      <circle cx="156" cy="48" r="4" fill="#FFFFFF" opacity="0.7" />
    </svg>
  );
}
