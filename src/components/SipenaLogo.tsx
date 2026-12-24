export function SipenaLogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="11" fill="#c8451a" />
      <circle cx="18" cy="10" r="4" fill="#ffcf5c" />
      <path
        fill="#ffffff"
        d="M6 13Q16 14 17 21V29Q14 25 6 24M30 13Q20 14 19 21V29Q22 25 30 24"
      />
    </svg>
  );
}

export function SipenaHeroIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="-10 0 600 340"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <path
          id="sipena-tw"
          d="M0 -15 Q2 -1 12 0 Q2 1 0 15 Q-2 1 -12 0 Q-2 -1 0 -15"
        />
        <g id="sipena-sprig" stroke="#194d42" strokeWidth="3" fill="#246553">
          <path d="M0 0Q0-43 12-114" fill="none" />
          <path d="M8-82Q-23-143 18-156Q42-144 8-82M2-49Q-44-63-40-100Q-10-107 2-49M5-64Q24-122 50-104Q54-83 5-64M0-21Q-35-15-49-59Q-20-70 0-21M1-29Q19-81 47-58Q44-35 1-29" />
        </g>
        <g id="sipena-flower">
          <path
            d="M0 0C-47-14-17-41-5-10C-16-53 20-52 9-12C34-41 52-6 14-3C48 7 27 36 7 9C18 40-17 47-8 10C-29 39-51 7 0 0"
            fill="#fff9e4"
          />
          <circle r="9" fill="#e68437" />
        </g>
      </defs>
      <circle cx="306" cy="164" r="141" fill="#ffc343" />
      <path
        fill="#fff9df"
        d="M40 102q2-21 29-20 17-48 51-10 30-6 34 30zM391 74q7-21 32-19 26-62 61-11 34-2 38 30z"
      />
      <path fill="#9fba76" d="M50 322C100 250 170 200 309 226C430 130 505 190 525 312Z" />
      <path fill="#52876a" d="M70 320C140 255 270 220 385 254C460 200 515 235 530 316Z" />
      <path fill="#204f43" d="M0 340C90 300 190 290 282 311C400 262 500 268 560 340Z" />
      <use href="#sipena-sprig" transform="translate(469 324) rotate(17) scale(1.32)" />
      <use href="#sipena-sprig" transform="translate(118 332) rotate(-26) scale(.83)" />
      <g fill="#bb5726">
        <use href="#sipena-tw" x="174" y="70" />
        <use href="#sipena-tw" x="93" y="160" />
        <use href="#sipena-tw" x="464" y="112" />
      </g>
      <g fill="#fffbe9">
        <use href="#sipena-tw" x="251" y="48" />
        <use href="#sipena-tw" x="397" y="107" />
        <use href="#sipena-tw" x="170" y="190" />
      </g>
      <g transform="translate(129 147) rotate(-10)">
        <path
          fill="#25675e"
          d="M35 15Q5 14 -8 -6L5 -4Q-8-44 32-13C48-60 93-16 67 4Q55 19 35 15"
        />
        <path fill="#82b79e" d="M48 0Q10 -55 -10 -35Q-2 0 48 0" />
        <circle cx="59" cy="-17" r="3" fill="#142e25" />
        <path fill="#a74123" d="M72-20L89-15 72-10Z" />
      </g>
      <g strokeLinejoin="round">
        <path
          fill="#dc5428"
          d="M379 295C474 343 503 266 448 199Q435 185 447 146C363 190 450 247 379 259Z"
        />
        <path
          fill="#ffefcd"
          d="M447 146Q437 184 449 202L434 199 430 214 417 209 412 221Q387 175 447 146"
        />
        <path fill="#d75026" d="M239 260Q243 183 297 176Q361 174 377 264Z" />
        <g transform="rotate(6 302 144)">
          <path
            fill="#e65e2f"
            d="M204 170Q220 158 235 121Q208 63 227 37Q260 47 283 90Q309 84 330 91Q352 44 385 37Q400 76 375 126Q393 161 410 170Q359 210 308 213Q263 209 204 170"
          />
          <path
            fill="#813923"
            d="M237 63Q234 86 245 110L265 95ZM373 62Q373 90 365 110L346 97Z"
          />
          <path
            fill="#ffefcd"
            d="M204 170Q264 130 307 183Q349 128 410 170Q363 214 306 216Q247 210 204 170"
          />
          <g stroke="#382b20" strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M252 138q10 12 21-1M340 137q11 12 21-1M306 183q1 10-10 9M306 183q0 10 10 9" />
          </g>
          <path fill="#382b20" d="M295 176Q307 170 318 176Q311 195 295 176" />
          <g fill="#f59f76">
            <ellipse cx="249" cy="165" rx="12" ry="6" />
            <ellipse cx="365" cy="163" rx="12" ry="6" />
          </g>
          <path
            stroke="#ffc97f"
            strokeWidth="4"
            strokeLinecap="round"
            d="M294 107l4 8M306 102v10M318 106l-3 9"
          />
        </g>
        <path
          fill="#103e39"
          stroke="#103e39"
          strokeWidth="8"
          d="M143 220Q219 209 298 251Q377 209 452 220L432 317Q367 305 298 337Q232 304 167 317Z"
        />
        <path
          fill="#fff7dd"
          stroke="#f5c68a"
          strokeWidth="3"
          d="M152 208Q228 190 298 241Q363 192 443 208L423 308Q362 299 298 331Q227 296 173 309Z"
        />
        <path
          fill="#fffdf2"
          d="M163 194Q233 186 298 241Q363 187 433 194L415 295Q362 289 298 329Q238 288 182 295Z"
        />
        <g fill="none" stroke="#d9b68c" strokeWidth="3" strokeLinecap="round">
          <path d="M298 245v82M211 232q33 1 64 23M208 249q32 1 62 20M328 267q28-17 64-20M327 252q31-19 68-23" />
        </g>
        <path fill="#b54023" d="M253 300l-6 40 13-8 9 13 5-37z" />
        <g fill="#a93d21">
          <ellipse cx="190" cy="208" rx="22" ry="16" transform="rotate(20 190 208)" />
          <ellipse cx="408" cy="207" rx="22" ry="16" transform="rotate(-22 408 207)" />
        </g>
      </g>
      <use href="#sipena-flower" transform="translate(88 293) scale(.67)" />
      <use href="#sipena-flower" transform="translate(493 272) scale(.8)" />
      <use href="#sipena-flower" transform="translate(522 318) scale(.42)" />
    </svg>
  );
}

/** Bukit selebar layar yang menyambung dengan kaki ilustrasi rubah. */
export function SipenaHills({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1200 160"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path fill="#9fba76" d="M0 70Q180 0 420 62T860 48T1200 30V160H0Z" />
      <path fill="#52876a" d="M0 112Q240 48 520 104T960 88T1200 78V160H0Z" />
      <path fill="#204f43" d="M0 142Q300 100 620 136T1200 118V160H0Z" />
    </svg>
  );
}
