import { useId } from "react";

/** Lambang: anak dari dua balok, lingkaran di atas lengkung. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#fff" />
      <circle cx="18" cy="11" r="5" fill="var(--color-plan)" />
      <path
        d="M9 29V27a9 9 0 0 1 18 0v2h-6v-2a3 3 0 0 0-6 0v2Z"
        fill="var(--color-brand)"
      />
    </svg>
  );
}

const SKIN = "#f3c9a0";
const HILL = "#bfe6cb";
const STEM = "#3f9d63";
const SHADE = "#4fa873";

function Face({ smile = 6 }: { smile?: number }) {
  return (
    <g stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" fill="none">
      <path d="M-10 0v3M10 0v3" strokeWidth="4.5" />
      <path d={`M-${smile} 12q${smile} 6 ${smile * 2} 0`} />
    </g>
  );
}

function Cloud({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M18 40a18 18 0 0 1 3-36 26 26 0 0 1 46 6 16 16 0 0 1 5 30Z"
      fill="#fff"
    />
  );
}

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 0v-46" stroke="#8a5a3c" strokeWidth="9" strokeLinecap="round" />
      <circle cx="-17" cy="-58" r="24" fill="var(--color-q4)" />
      <circle cx="18" cy="-62" r="22" fill="var(--color-q4)" />
      <circle cx="0" cy="-84" r="27" fill="var(--color-q4)" />
    </g>
  );
}

type Spot = [x: number, y: number, color?: string];

/** Makin dekat ke depan (y besar), makin besar ukurannya. */
const nearness = (y: number) => 0.45 + (y - 330) / 160;

function Flower({ spot: [x, y, color] }: { spot: Spot }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${nearness(y)})`}>
      <path
        d="M0 0v-30M0-2q-3-11-13-12M0-2q3-9 12-11"
        fill="none"
        stroke={STEM}
        strokeWidth="4"
        strokeLinecap="round"
      />
      {[0, 72, 144, 216, 288].map((angle) => (
        <circle
          key={angle}
          cy="-41"
          r="6.5"
          fill={`var(--color-${color})`}
          transform={`rotate(${angle} 0 -34)`}
        />
      ))}
      <circle cy="-34" r="4.5" fill="#fff" />
    </g>
  );
}

function Tuft({ spot: [x, y] }: { spot: Spot }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${nearness(y)})`}
      d="M0 0q-1-10-9-15M0 0v-20M0 0q1-10 9-15"
      fill="none"
      stroke={SHADE}
      strokeWidth="4"
      strokeLinecap="round"
    />
  );
}

/** Garis cakrawala yang bergelombang pelan, lalu turun jauh ke bawah gambar. */
function meadow() {
  const spans = [420, 340, 500, 380];
  const levels = [318, 302, 322, 308];
  let x = -3000;
  let d = `M${x} ${levels[0]}`;
  for (let i = 1; x < 3600; i++) {
    const span = spans[i % 4];
    const rise = levels[i % 4] - levels[(i - 1) % 4];
    d += `c${span / 2} 0 ${span / 2} ${rise} ${span} ${rise}`;
    x += span;
  }
  return `${d}V760H-3000Z`;
}

const MEADOW = meadow();
const HILLS: [number, number, number][] = [
  [-1500, 420, 74], [-900, 380, 92], [-330, 350, 70], [150, 280, 84], [520, 300, 66],
  [1000, 420, 88], [1650, 400, 70],
];
// Di belakang orang, lalu di depan orang.
const FAR_FLOWERS: Spot[] = [
  [-1010, 366, "sun"], [-820, 352, "care"], [-560, 372, "result"], [-325, 362, "plan"],
  [-215, 374, "care"], [30, 356, "sun"], [205, 352, "result"], [612, 360, "care"],
  [760, 372, "sun"], [930, 352, "plan"], [1180, 368, "result"], [1420, 354, "care"],
];
const NEAR_FLOWERS: Spot[] = [
  [-930, 424, "plan"], [-690, 432, "sun"], [-480, 420, "care"], [-300, 434, "sun"],
  [-90, 426, "result"], [48, 430, "plan"], [346, 436, "sun"], [622, 428, "result"],
  [850, 432, "care"], [1060, 422, "sun"], [1300, 434, "plan"],
];
const TUFTS: Spot[] = [
  [-1080, 412], [-760, 392], [-620, 414], [-420, 386], [-160, 408], [-30, 384], [170, 424],
  [404, 420], [520, 430], [690, 396], [800, 418], [980, 392], [1120, 416], [1370, 400],
];

/**
 * Guru mengamati dua anak menyusun balok di padang rumput. Padangnya satu bidang
 * yang mulai dari cakrawala di belakang mereka, melewati tepi bawah gambar, dan
 * memudar jadi putih di belakang bagian halaman berikutnya. `wide` menambah awan
 * di luar tepi gambar.
 */
export function PlaygroundIllustration({
  className = "",
  wide = false,
}: {
  className?: string;
  wide?: boolean;
}) {
  const ground = useId();
  return (
    <svg
      className={`overflow-visible ${className}`}
      viewBox="0 0 640 420"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={ground} gradientUnits="userSpaceOnUse" x1="0" y1="310" x2="0" y2="740">
          <stop offset="0" stopColor="#74c48f" />
          <stop offset="0.3" stopColor="#97d6aa" />
          <stop offset="0.62" stopColor="#d9f0e0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
      </defs>
      <circle cx="92" cy="84" r="36" fill="var(--color-sun)" />
      <Cloud x={160} y={40} />
      <Cloud x={404} y={18} scale={0.8} />
      {wide && (
        <>
          <Cloud x={-150} y={36} scale={0.9} />
          <Cloud x={760} y={70} />
        </>
      )}
      {HILLS.map(([x, rx, ry]) => (
        <ellipse key={x} cx={x} cy="340" rx={rx} ry={ry} fill={HILL} />
      ))}
      <path d={MEADOW} fill={`url(#${ground})`} />
      <Tree x={-52} y={352} scale={0.92} />
      <Tree x={-112} y={340} scale={0.62} />
      <Tree x={752} y={350} scale={1.1} />
      <Tree x={826} y={338} scale={0.75} />
      {FAR_FLOWERS.map((spot) => (
        <Flower key={spot[0]} spot={spot} />
      ))}

      {/* Bayangan tempat semua orang dan benda berpijak */}
      <g fill={SHADE} opacity="0.45">
        <ellipse cx="124" cy="392" rx="62" ry="9" />
        <ellipse cx="292" cy="392" rx="94" ry="10" />
        <ellipse cx="420" cy="392" rx="60" ry="9" />
        <ellipse cx="536" cy="392" rx="80" ry="10" />
      </g>

      <g transform="translate(20 22)">
        {/* Bangunan balok */}
        <path fill="var(--color-plan)" d="M196 370V268h152v102h-42v-24a34 34 0 0 0-68 0v24Z" />
        <rect x="186" y="246" width="172" height="22" rx="4" fill="var(--color-sun)" />
        <rect x="208" y="176" width="38" height="70" rx="4" fill="var(--color-act)" />
        <rect x="298" y="176" width="38" height="70" rx="4" fill="var(--color-care)" />
        <circle cx="272" cy="216" r="25" fill="#fff" />
        <rect x="196" y="156" width="152" height="20" rx="4" fill="var(--color-result)" />
        <path fill="var(--color-q1)" d="M272 82l52 74H220Z" />

        {/* Anak kiri meletakkan balok */}
        <path fill="var(--color-act)" d="M58 370v-62a45 45 0 0 1 90 0v62Z" />
        <path
          d="M132 300Q168 270 170 224"
          fill="none"
          stroke="var(--color-act)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <rect x="151" y="172" width="38" height="38" rx="4" fill="var(--color-sun)" />
        <circle cx="170" cy="216" r="12" fill={SKIN} />
        <circle cx="103" cy="226" r="43" fill={SKIN} />
        <path
          fill="var(--color-ink)"
          d="M59 226a44 44 0 0 1 88-4q-24 2-38-16-16 18-50 20Z"
        />
        <g transform="translate(112 232)">
          <Face />
        </g>

        {/* Anak kanan duduk memegang bola */}
        <path fill="var(--color-care)" d="M366 370v-38a38 38 0 0 1 76 0v38Z" />
        <circle cx="404" cy="266" r="38" fill={SKIN} />
        <circle cx="368" cy="240" r="13" fill="var(--color-ink)" />
        <circle cx="440" cy="240" r="13" fill="var(--color-ink)" />
        <path fill="var(--color-ink)" d="M366 264a38 38 0 0 1 76 0q-38-22-76 0Z" />
        <g transform="translate(396 272)">
          <Face smile={5} />
        </g>
        <circle cx="380" cy="348" r="21" fill="var(--color-q3)" />
        <circle cx="402" cy="344" r="10" fill={SKIN} />

        {/* Guru mencatat pengamatan */}
        <path fill="var(--color-side)" d="M452 370V206a62 62 0 0 1 124 0v164Z" />
        <path
          fill="var(--color-brand)"
          d="M514 60c-42 0-66 32-66 76 0 40-8 62-14 82 44 26 116 26 160 0-6-20-14-42-14-82 0-44-24-76-66-76Z"
        />
        <ellipse cx="506" cy="136" rx="42" ry="46" fill={SKIN} />
        <g transform="translate(498 138)">
          <Face smile={7} />
        </g>
        <g transform="rotate(-8 480 290)">
          <rect x="436" y="246" width="78" height="98" rx="7" fill="#fff" />
          <rect x="460" y="238" width="30" height="16" rx="5" fill="var(--color-sun)" />
          <g fill="none" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M448 274l5 5 9-10M448 298l5 5 9-10M448 322l5 5 9-10" stroke="var(--color-q4)" />
            <path d="M474 275h27M474 299h27M474 323h16" stroke="var(--color-control)" />
          </g>
        </g>
        <circle cx="517" cy="300" r="14" fill={SKIN} />
      </g>

      {/* Balok yang belum tersusun */}
      <ellipse cx="222" cy="424" rx="34" ry="6" fill={SHADE} opacity="0.45" />
      <rect x="194" y="396" width="28" height="28" rx="4" fill="var(--color-result)" />
      <path d="M226 424l15-26 15 26Z" fill="var(--color-q1)" />

      {TUFTS.map((spot) => (
        <Tuft key={spot[0]} spot={spot} />
      ))}
      {NEAR_FLOWERS.map((spot) => (
        <Flower key={spot[0]} spot={spot} />
      ))}
    </svg>
  );
}
