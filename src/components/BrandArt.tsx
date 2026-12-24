/** Lambang: anak dari dua balok, lingkaran di atas lengkung. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="var(--color-brand)" />
      <circle cx="18" cy="11" r="5" fill="var(--color-sun)" />
      <path d="M9 29V27a9 9 0 0 1 18 0v2h-6v-2a3 3 0 0 0-6 0v2Z" fill="#fff" />
    </svg>
  );
}

const WOOD = "#f7dcb4";
const MID = "#7f97e3";
const LIGHT = "#b7c5f2";

function Face({ smile = 6 }: { smile?: number }) {
  return (
    <g stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" fill="none">
      <path d="M-10 0v3M10 0v3" strokeWidth="4.5" />
      <path d={`M-${smile} 12q${smile} 6 ${smile * 2} 0`} />
    </g>
  );
}

/** Guru mengamati dua anak menyusun balok, digambar seperti boneka kayu. */
export function BlocksIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 600 370"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Bangunan balok */}
      <path fill="var(--color-brand)" d="M196 370V268h152v102h-42v-24a34 34 0 0 0-68 0v24Z" />
      <rect x="186" y="246" width="172" height="22" rx="4" fill={LIGHT} />
      <rect x="208" y="176" width="38" height="70" rx="4" fill={MID} />
      <rect x="298" y="176" width="38" height="70" rx="4" fill={MID} />
      <circle cx="272" cy="216" r="26" fill="#fff" />
      <rect x="196" y="156" width="152" height="20" rx="4" fill="var(--color-brand)" />
      <path fill="var(--color-sun)" d="M272 82l52 74H220Z" strokeLinejoin="round" />

      {/* Anak kiri meletakkan balok */}
      <path fill={MID} d="M58 370v-62a45 45 0 0 1 90 0v62Z" />
      <path
        d="M132 300Q168 270 170 224"
        fill="none"
        stroke={MID}
        strokeWidth="22"
        strokeLinecap="round"
      />
      <circle cx="170" cy="216" r="12" fill={WOOD} />
      <rect x="150" y="170" width="38" height="38" rx="4" fill="#fff" />
      <circle cx="103" cy="226" r="43" fill={WOOD} />
      <path
        fill="var(--color-ink)"
        d="M59 226a44 44 0 0 1 88-4q-24 2-38-16-16 18-50 20Z"
      />
      <g transform="translate(112 232)">
        <Face />
      </g>

      {/* Anak kanan duduk memegang bola */}
      <path fill={LIGHT} d="M366 370v-38a38 38 0 0 1 76 0v38Z" />
      <circle cx="404" cy="266" r="38" fill={WOOD} />
      <circle cx="368" cy="240" r="13" fill="var(--color-ink)" />
      <circle cx="440" cy="240" r="13" fill="var(--color-ink)" />
      <path fill="var(--color-ink)" d="M366 264a38 38 0 0 1 76 0q-38-22-76 0Z" />
      <g transform="translate(396 272)">
        <Face smile={5} />
      </g>
      <circle cx="380" cy="348" r="21" fill="var(--color-sun)" />
      <circle cx="402" cy="344" r="10" fill={WOOD} />

      {/* Guru mencatat pengamatan */}
      <path fill="var(--color-ink)" d="M452 370V206a62 62 0 0 1 124 0v164Z" />
      <path
        fill="var(--color-brand)"
        d="M514 60c-42 0-66 32-66 76 0 40-8 62-14 82 44 26 116 26 160 0-6-20-14-42-14-82 0-44-24-76-66-76Z"
      />
      <ellipse cx="506" cy="136" rx="42" ry="46" fill={WOOD} />
      <g transform="translate(498 138)">
        <Face smile={7} />
      </g>
      <g transform="rotate(-8 480 290)">
        <rect x="436" y="246" width="78" height="98" rx="7" fill="#fff" />
        <rect x="460" y="238" width="30" height="16" rx="5" fill="var(--color-sun)" />
        <g
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M448 274l5 5 9-10M448 298l5 5 9-10M448 322l5 5 9-10" />
          <path d="M474 275h27M474 299h27M474 323h16" stroke={LIGHT} />
        </g>
      </g>
      <circle cx="517" cy="300" r="14" fill={WOOD} />
    </svg>
  );
}
