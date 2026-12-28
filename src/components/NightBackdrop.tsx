/**
 * Static New Year's night graveyard atmosphere.
 * Intentionally contains zero animations to honor the single signature moment.
 */
export function NightBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
    >
      {/* Night sky base + distant horizon warmth */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 44% at 50% 78%, rgba(232, 49, 122, 0.14) 0%, rgba(255, 176, 0, 0.05) 38%, rgba(27, 24, 66, 0) 72%), linear-gradient(180deg, #120F2E 0%, #1B1842 54%, #211B48 82%, #161336 100%)',
        }}
      />

      {/* Subtle stars & crescent moon SVG */}
      <svg
        className="absolute inset-x-0 top-0 h-[55vh] w-full opacity-90"
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMin slice"
      >
        <defs>
          <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD166" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFD166" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Crescent moon tucked cleanly away from centered header */}
        <circle cx="116" cy="96" r="68" fill="url(#moonHalo)" />
        <circle cx="116" cy="96" r="22" fill="#DDD9CE" opacity="0.92" />
        <circle cx="125" cy="90" r="19" fill="#141133" />

        {/* Quiet static starfield */}
        <circle cx="212" cy="48" r="1.4" fill="#DDD9CE" opacity="0.65" />
        <circle cx="288" cy="112" r="1.1" fill="#FFD166" opacity="0.55" />
        <circle cx="354" cy="36" r="1.3" fill="#DDD9CE" opacity="0.45" />
        <circle cx="482" cy="64" r="1.5" fill="#DDD9CE" opacity="0.62" />
        <circle cx="566" cy="32" r="1.1" fill="#FFD166" opacity="0.6" />
        <circle cx="642" cy="92" r="1.6" fill="#DDD9CE" opacity="0.72" />
        <circle cx="718" cy="54" r="1.2" fill="#DDD9CE" opacity="0.52" />
        <circle cx="754" cy="144" r="1.4" fill="#FFD166" opacity="0.48" />
        <circle cx="66" cy="176" r="1.2" fill="#DDD9CE" opacity="0.45" />
        <circle cx="172" cy="198" r="1" fill="#DDD9CE" opacity="0.38" />
        <circle cx="690" cy="212" r="1.2" fill="#DDD9CE" opacity="0.42" />
        <circle cx="598" cy="172" r="1" fill="#DDD9CE" opacity="0.35" />

        {/* Two subtle four-point star glints */}
        <path
          d="M642 84v16M634 92h16"
          stroke="#FFD166"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M212 42v12M206 48h12"
          stroke="#DDD9CE"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.42"
        />
      </svg>

      {/* Distant graveyard hills, cypress trees & fence silhouette */}
      <svg
        className="absolute inset-x-0 bottom-0 h-[30vh] w-full min-h-[160px]"
        viewBox="0 0 1200 260"
        preserveAspectRatio="xMidYMax slice"
      >
        {/* Back ridge */}
        <path
          d="M0 260V152Q220 96 470 144T960 126Q1090 112 1200 146V260Z"
          fill="#151236"
        />
        {/* Cypress silhouettes on distant left & right edges */}
        <path
          d="M92 162Q112 108 100 66Q88 108 108 162Z"
          fill="#110E2B"
        />
        <path
          d="M126 168Q142 124 134 92Q126 124 142 168Z"
          fill="#110E2B"
        />
        <path
          d="M1076 154Q1096 96 1084 52Q1072 96 1092 154Z"
          fill="#110E2B"
        />
        <path
          d="M1118 166Q1134 126 1124 96Q1114 126 1130 166Z"
          fill="#110E2B"
        />
        {/* Mid mossy mound */}
        <path
          d="M0 260V190Q290 154 600 176T1200 184V260Z"
          fill="#254330"
          opacity="0.85"
        />
        {/* Foreground moss band */}
        <path
          d="M0 260V218Q340 198 640 212T1200 214V260Z"
          fill="#3F6B4E"
          opacity="0.38"
        />
      </svg>

      {/* Screenprint grain overlay */}
      <div className="poster-grain absolute inset-0" />
    </div>
  );
}
