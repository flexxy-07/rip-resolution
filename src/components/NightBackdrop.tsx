/**
 * Illustrated static New Year's night graveyard panorama.
 * Zero animations — preserves the single signature stone reveal as the hero moment.
 */
export function NightBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
    >
      {/* Night sky base + distant New Year's horizon glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 92% 48% at 50% 76%, rgba(232, 49, 122, 0.2) 0%, rgba(255, 176, 0, 0.08) 34%, rgba(27, 24, 66, 0) 72%), radial-gradient(circle at 18% 14%, rgba(255, 209, 102, 0.08) 0%, transparent 40%), linear-gradient(180deg, #0E0C26 0%, #161337 32%, #1B1842 64%, #251C4C 86%, #141230 100%)',
        }}
      />

      {/* Stars, moon halo, constellations & subtle corner marigold festoons */}
      <svg
        className="absolute inset-x-0 top-0 h-[62vh] w-full"
        viewBox="0 0 1200 560"
        preserveAspectRatio="xMidYMin slice"
      >
        <defs>
          <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD166" stopOpacity="0.24" />
            <stop offset="50%" stopColor="#FFB000" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFB000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Quiet constellation lines on flanks */}
        <g stroke="#C9C5BA" strokeOpacity="0.14" strokeWidth="1" fill="none">
          <polyline points="86,214 142,188 186,228 242,204" />
          <polyline points="962,164 1024,132 1084,174 1138,142" />
        </g>

        {/* Crescent moon */}
        <circle cx="158" cy="108" r="96" fill="url(#moonHalo)" />
        <circle cx="158" cy="108" r="28" fill="#E3DFD3" opacity="0.94" />
        <circle cx="170" cy="99" r="24" fill="#120F2E" />

        {/* Subtle starfield */}
        <g fill="#DDD9CE">
          <circle cx="62" cy="54" r="1.4" opacity="0.55" />
          <circle cx="86" cy="214" r="2" opacity="0.65" />
          <circle cx="142" cy="188" r="1.7" opacity="0.6" />
          <circle cx="186" cy="228" r="1.6" opacity="0.5" />
          <circle cx="242" cy="204" r="2" opacity="0.65" />
          <circle cx="294" cy="68" r="1.3" opacity="0.45" />
          <circle cx="378" cy="128" r="1.1" opacity="0.4" />
          <circle cx="446" cy="44" r="1.4" opacity="0.52" />
          <circle cx="728" cy="48" r="1.3" opacity="0.5" />
          <circle cx="812" cy="116" r="1.2" opacity="0.42" />
          <circle cx="894" cy="72" r="1.6" opacity="0.62" />
          <circle cx="962" cy="164" r="1.9" opacity="0.65" />
          <circle cx="1024" cy="132" r="2.2" opacity="0.72" />
          <circle cx="1084" cy="174" r="1.6" opacity="0.52" />
          <circle cx="1138" cy="142" r="1.8" opacity="0.62" />
          <circle cx="1148" cy="242" r="1.2" opacity="0.4" />
          <circle cx="64" cy="288" r="1.2" opacity="0.38" />
          <circle cx="272" cy="272" r="1.3" opacity="0.36" />
          <circle cx="918" cy="264" r="1.2" opacity="0.38" />
          <circle cx="1096" cy="296" r="1.3" opacity="0.42" />
        </g>

        {/* Warm marigold stars & 4-point sparkles */}
        <g fill="#FFD166">
          <circle cx="322" cy="162" r="1.6" opacity="0.72" />
          <circle cx="852" cy="192" r="1.5" opacity="0.65" />
          <circle cx="1064" cy="68" r="1.7" opacity="0.78" />
        </g>
        <g stroke="#FFD166" strokeLinecap="round" strokeWidth="1.4" opacity="0.65">
          <path d="M1024 120v24M1012 132h24" />
          <path d="M322 154v16M314 162h16" stroke="#E3DFD3" opacity="0.48" />
          <path d="M894 62v20M884 72h20" stroke="#FF92C0" opacity="0.45" />
        </g>

        {/* Subtle distant glowing marigold festoons draped across top corners (desktop wings) */}
        <g opacity="0.82">
          <path
            d="M-10 38 Q92 94 210 -8"
            fill="none"
            stroke="#EDE4D0"
            strokeWidth="1.6"
            strokeOpacity="0.45"
          />
          <circle cx="28" cy="54" r="6" fill="#FFB000" />
          <circle cx="58" cy="62" r="6.5" fill="#F59300" />
          <circle cx="90" cy="60" r="6.5" fill="#FFB000" />
          <circle cx="122" cy="49" r="6" fill="#FFD166" />
          <circle cx="152" cy="31" r="6" fill="#E8317A" />
          <circle cx="180" cy="11" r="5.5" fill="#FFB000" />

          <path
            d="M990 -8 Q1108 94 1210 38"
            fill="none"
            stroke="#EDE4D0"
            strokeWidth="1.6"
            strokeOpacity="0.45"
          />
          <circle cx="1020" cy="11" r="5.5" fill="#FFB000" />
          <circle cx="1048" cy="31" r="6" fill="#E8317A" />
          <circle cx="1078" cy="49" r="6" fill="#FFD166" />
          <circle cx="1110" cy="60" r="6.5" fill="#FFB000" />
          <circle cx="1142" cy="62" r="6.5" fill="#F59300" />
          <circle cx="1172" cy="54" r="6" fill="#FFB000" />
        </g>
      </svg>

      {/* Distant skyline, rolling graveyard hills, crooked headstones, wrought iron fence & warm diyas */}
      <svg
        className="absolute inset-x-0 bottom-0 h-[36vh] w-full min-h-[210px]"
        viewBox="0 0 1200 320"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <radialGradient id="diyaGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFB000" stopOpacity="0.58" />
            <stop offset="45%" stopColor="#E8317A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFB000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Distant dark town roofs / spires silhouette (New Year's Eve far away) */}
        <path
          d="M0 240 L0 198 L34 198 L34 176 L58 176 L58 198 L88 198 L88 164 L102 152 L116 164 L116 198 L158 198 L158 182 L194 182 L194 210 L1012 210 L1012 184 L1046 184 L1046 160 L1068 160 L1068 140 L1076 122 L1084 140 L1084 160 L1106 160 L1106 194 L1146 194 L1146 174 L1178 174 L1178 198 L1200 198 L1200 240 Z"
          fill="#120F2B"
          opacity="0.88"
        />
        {/* Tiny warm party windows far off */}
        <g fill="#FFB000" opacity="0.62">
          <rect x="42" y="186" width="4" height="5" rx="0.5" />
          <rect x="98" y="172" width="4" height="6" rx="0.5" />
          <rect x="168" y="190" width="4" height="4" rx="0.5" />
          <rect x="1054" y="172" width="4" height="5" rx="0.5" />
          <rect x="1074" y="150" width="4" height="6" rx="0.5" />
          <rect x="1156" y="182" width="4" height="5" rx="0.5" />
        </g>
        <g fill="#E8317A" opacity="0.55">
          <rect x="106" y="184" width="3" height="4" rx="0.5" />
          <rect x="1090" y="174" width="3" height="4" rx="0.5" />
        </g>

        {/* Back hill ridge */}
        <path
          d="M0 320V206Q210 148 450 202T930 184Q1075 162 1200 198V320Z"
          fill="#151235"
        />

        {/* Cypress silhouettes on flanks */}
        <path d="M74 216Q94 150 82 98Q70 150 90 216Z" fill="#0F0D28" />
        <path d="M116 224Q132 170 124 132Q114 170 130 224Z" fill="#0F0D28" />
        <path d="M1044 210Q1062 146 1052 94Q1040 146 1058 210Z" fill="#0F0D28" />
        <path d="M1126 222Q1144 166 1134 126Q1124 166 1142 222Z" fill="#0F0D28" />

        {/* Crooked distant headstones on left & right wings */}
        <g fill="#1F2442" stroke="#0E0C24" strokeWidth="1.5">
          <g transform="translate(178 218) rotate(-6)">
            <path d="M-12 24V2a12 12 0 0 1 24 0v22z" />
          </g>
          <g transform="translate(232 226) rotate(4)">
            <path d="M-10 20V2a10 10 0 0 1 20 0v18z" />
          </g>
          <g transform="translate(974 220) rotate(5)">
            <path d="M-12 24V2a12 12 0 0 1 24 0v22z" />
          </g>
          <g transform="translate(1018 228) rotate(-5)">
            <path d="M-9 18V2a9 9 0 0 1 18 0v16z" />
          </g>
        </g>

        {/* Wrought-iron cemetery fence rail + pickets */}
        <g fill="#100D28" stroke="#100D28">
          <rect x="0" y="232" width="1200" height="3" opacity="0.85" />
          <rect x="0" y="252" width="1200" height="3" opacity="0.85" />
          {Array.from({ length: 30 }).map((_, idx) => {
            const x = idx * 41 + 10;
            return (
              <path
                key={idx}
                d={`M${x} 268V220l2.2-6 2.2 6v48z`}
                opacity="0.85"
              />
            );
          })}
        </g>

        {/* Mid mossy graveyard hill */}
        <path
          d="M0 320V248Q280 206 600 234T1200 242V320Z"
          fill="#254330"
          opacity="0.92"
        />

        {/* Soft glowing clay diyas resting on the mossy ridge */}
        <g>
          <circle cx="152" cy="242" r="28" fill="url(#diyaGlow)" />
          <ellipse cx="152" cy="245" rx="7" ry="3.5" fill="#7A4519" />
          <path d="M152 232q4 6 0 11q-4-5 0-11z" fill="#FFD166" />

          <circle cx="1056" cy="238" r="28" fill="url(#diyaGlow)" />
          <ellipse cx="1056" cy="241" rx="7" ry="3.5" fill="#7A4519" />
          <path d="M1056 228q4 6 0 11q-4-5 0-11z" fill="#FFD166" />
        </g>

        {/* Foreground moss turf */}
        <path
          d="M0 320V276Q340 254 640 270T1200 272V320Z"
          fill="#3F6B4E"
          opacity="0.46"
        />
      </svg>

      {/* Screenprint grain overlay */}
      <div className="poster-grain absolute inset-0" />
    </div>
  );
}
