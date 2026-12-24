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
const GRASS = "#8fd2a4";
const GRASS_DEEP = "#5fb880";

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

function Flower({ x, y = 398, color }: { x: number; y?: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0v-22" stroke={GRASS_DEEP} strokeWidth="4" strokeLinecap="round" />
      <circle cy="-28" r="9" fill={color} />
      <circle cy="-28" r="3.5" fill="#fff" />
    </g>
  );
}

/**
 * Guru mengamati dua anak menyusun balok di halaman sekolah. `wide` menambah
 * bukit dan pohon di luar tepi gambar untuk bagian selebar layar.
 */
export function PlaygroundIllustration({
  className = "",
  wide = false,
}: {
  className?: string;
  wide?: boolean;
}) {
  return (
    <svg
      className={`overflow-visible ${className}`}
      viewBox="0 0 640 420"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="92" cy="84" r="36" fill="var(--color-sun)" />
      <Cloud x={160} y={40} />
      <Cloud x={404} y={18} scale={0.8} />
      {wide && (
        <>
          <Cloud x={-150} y={36} scale={0.9} />
          <Cloud x={760} y={70} />
          <ellipse cx="-330" cy="428" rx="330" ry="84" fill={GRASS} />
          <ellipse cx="-900" cy="432" rx="360" ry="98" fill={GRASS} />
          <ellipse cx="1000" cy="430" rx="420" ry="104" fill={GRASS} />
          <Tree x={-52} y={390} scale={0.92} />
          <Tree x={-112} y={392} scale={0.62} />
          <Tree x={752} y={390} scale={1.1} />
          <Tree x={826} y={392} scale={0.75} />
          <Flower x={-180} color="var(--color-plan)" />
          <Flower x={-420} color="var(--color-care)" />
          <Flower x={-450} color="var(--color-sun)" />
          <Flower x={-700} color="var(--color-result)" />
        </>
      )}
      <ellipse cx="150" cy="420" rx="260" ry="92" fill={GRASS} />
      <ellipse cx="500" cy="424" rx="270" ry="78" fill={GRASS} />
      {/* Rumput melewati tepi gambar supaya menyambung selebar bagian halaman. */}
      <path d="M-3000 386h6640v36H-3000Z" fill={GRASS_DEEP} />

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

      <Flower x={34} color="var(--color-care)" />
      <Flower x={62} color="var(--color-sun)" />
      <Flower x={618} color="var(--color-plan)" />
    </svg>
  );
}

/**
 * Tepi bawah satu lapis rumput: puncak dan lembah bergantian dengan panjang
 * yang tidak seragam. Sumbu x berpusat di tengah layar.
 */
function hills(start: number, spans: number[], levels: number[], top = 0) {
  let x = start;
  let d = `M${start} ${top}V${levels[0]}`;
  for (let i = 1; x < 2400; i++) {
    const span = spans[i % spans.length];
    const y = levels[i % levels.length];
    d += `c${span / 2} 0 ${span / 2} ${y - levels[(i - 1) % levels.length]} ${span} ${y - levels[(i - 1) % levels.length]}`;
    x += span;
  }
  return `${d}V${top}Z`;
}

const HILLS_FRONT = hills(-2400, [230, 310, 190, 270], [16, 44, 12, 36, 20, 48], -6);
const HILLS_MIDDLE = hills(-2520, [280, 200, 340, 240], [72, 44, 80, 52, 66, 40]);
const HILLS_BACK = hills(-2460, [320, 240, 260, 380], [84, 112, 78, 106]);

const TUFTS = [
  [-860, 92], [-590, 70], [-330, 94], [-120, 72], [90, 96], [262, 74], [470, 92], [700, 72], [930, 90],
];
const FLOWERS: [number, number, string][] = [
  [-780, 78, "care"], [-480, 90, "sun"], [-456, 96, "result"], [-215, 84, "plan"],
  [190, 88, "care"], [214, 94, "sun"], [560, 82, "result"], [820, 88, "plan"],
];

function Tuft({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M0 0q-1-9-7-13M0 0v-17M0 0q1-9 7-13"
      fill="none"
      stroke={GRASS_DEEP}
      strokeWidth="3"
      strokeLinecap="round"
    />
  );
}

/**
 * Rumput dari gambar yang turun berlapis ke bagian di bawahnya lalu memudar di
 * belakang isinya. Lapisannya menimpa beberapa piksel gambar supaya sambungannya
 * tidak terlihat; induknya perlu `isolate` agar warna pudar tetap di belakang.
 */
export function GrassEdge({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative h-16 sm:h-26 ${className}`}>
      <div className="absolute inset-x-0 top-0 -z-10 h-56 [border-image:linear-gradient(to_bottom,#def2e4_30%,#fff)_fill_0//0_100vmax] sm:h-75" />
      <svg
        className="absolute inset-0 h-full w-full overflow-visible [clip-path:inset(-8px_-100vmax_-1rem)]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <svg x="50%" className="overflow-visible">
          <g className="scale-[0.62] sm:scale-100">
            <path d={HILLS_BACK} fill="#bce5c9" />
            <path d={HILLS_MIDDLE} fill={GRASS} />
            <path d={HILLS_FRONT} fill={GRASS_DEEP} />
            {TUFTS.map(([x, y]) => (
              <Tuft key={x} x={x} y={y} />
            ))}
            {FLOWERS.map(([x, y, color]) => (
              <Flower key={x} x={x} y={y} color={`var(--color-${color})`} />
            ))}
          </g>
        </svg>
      </svg>
    </div>
  );
}
