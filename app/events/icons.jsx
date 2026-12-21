const Svg = ({ children }) => (
  <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const FILL = "rgba(252,195,31,.25)";

export const ICONS = {
  dance: (
    <Svg>
      <circle cx="50" cy="20" r="6" fill="currentColor" />
      <path d="M50 29C47 44 53 54 50 62M50 36C38 31 32 25 27 14M50 36C62 32 70 28 77 19M50 62C43 74 37 82 27 87M50 62C60 70 68 73 77 68" />
    </Svg>
  ),
  music: (
    <Svg>
      <ellipse cx="40" cy="66" rx="22" ry="18" transform="rotate(-40 40 66)" fill={FILL} />
      <ellipse cx="56" cy="50" rx="12" ry="10" transform="rotate(-40 56 50)" fill={FILL} />
      <circle cx="46" cy="60" r="4.5" />
      <path d="M62 44L86 14M82 10L92 20" strokeWidth="4.5" />
    </Svg>
  ),
  dramatics: (
    <Svg>
      <path d="M0 100V82L26 78L40 66L54 71L68 62L100 66V100Z" fill="currentColor" opacity=".55" />
      <circle cx="52" cy="30" r="4.5" fill="currentColor" />
      <path d="M52 36L50 62" strokeWidth="4.5" />
      <path d="M52 40C64 42 78 52 88 46C82 58 66 62 52 60Z" fill="rgba(252,195,31,.45)" />
      <path d="M50 62L44 70M50 62L58 68" />
    </Svg>
  ),
  literary: (
    <Svg>
      <path d="M50 74C40 66 24 66 12 70V42C24 38 40 38 50 46Z" fill="rgba(252,195,31,.2)" />
      <path d="M50 74C60 66 76 66 88 70V42C76 38 60 38 50 46Z" fill="rgba(252,195,31,.2)" />
      <path d="M88 8C70 16 58 34 54 56C68 50 82 34 88 8Z" fill="rgba(252,195,31,.5)" />
      <path d="M54 56L46 74" />
    </Svg>
  ),
  film: (
    <Svg>
      <circle cx="37" cy="24" r="11" />
      <circle cx="63" cy="24" r="11" />
      <rect x="26" y="38" width="42" height="24" rx="3" fill={FILL} />
      <path d="M68 44L86 37V63L68 56Z" />
      <path d="M42 62L32 92M54 62V92M64 62L76 92" />
    </Svg>
  ),
  quiz: (
    <Svg>
      <circle cx="50" cy="46" r="28" fill={FILL} />
      <path d="M38 24L30 12M62 24L70 12" />
      <path d="M40 40C40 28 60 28 60 40C60 49 50 49 50 58" strokeWidth="4" />
      <circle cx="50" cy="68" r="3" fill="currentColor" />
      <path d="M36 82H64" />
    </Svg>
  ),
  fineart: (
    <Svg>
      <path d="M50 16C30 16 14 30 14 50C14 70 30 84 46 84C55 84 57 77 53 71C49 65 53 60 60 60H72C82 60 88 53 88 44C88 28 72 16 50 16Z" fill={FILL} />
      <circle cx="33" cy="44" r="4" fill="currentColor" />
      <circle cx="46" cy="30" r="4" fill="currentColor" />
      <circle cx="64" cy="32" r="4" fill="currentColor" />
      <circle cx="74" cy="46" r="4" fill="currentColor" />
    </Svg>
  ),
  humor: (
    <Svg>
      <path d="M22 22H78V50C78 68 65 80 50 80C35 80 22 68 22 50Z" fill={FILL} />
      <path d="M33 42Q39 35 45 42M55 42Q61 35 67 42" />
      <path d="M34 56Q50 74 66 56" strokeWidth="4" />
    </Svg>
  ),
  fashion: (
    <Svg>
      <path d="M40 16L50 28L60 16" />
      <path d="M40 16L37 44L44 48L24 86H76L56 48L63 44L60 16" fill={FILL} />
      <path d="M44 48H56" />
    </Svg>
  ),
  game: (
    <Svg>
      <path d="M28 36H72C84 36 91 50 89 64C87 77 76 79 70 71L64 62H36L30 71C24 79 13 77 11 64C9 50 16 36 28 36Z" fill={FILL} />
      <path d="M32 45V59M25 52H39" />
      <circle cx="66" cy="47" r="3.2" fill="currentColor" />
      <circle cx="75" cy="55" r="3.2" fill="currentColor" />
    </Svg>
  ),
  culinary: (
    <Svg>
      <path d="M30 54C16 52 14 32 29 29C31 18 46 14 52 23C58 16 74 20 72 31C87 34 85 52 70 54V72H30Z" fill={FILL} />
      <path d="M30 64H70" />
    </Svg>
  ),
  star: (
    <Svg>
      <path d="M50 12L60 40L88 50L60 60L50 88L40 60L12 50L40 40Z" fill={FILL} />
    </Svg>
  ),
};

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };

export const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" {...stroke} aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);
export const PinIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
  </svg>
);
export const TrophyIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" {...stroke} aria-hidden="true">
    <path d="M8 4h8v6a4 4 0 0 1-8 0V4ZM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8M9.5 18h5" />
  </svg>
);
export const UsersIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" {...stroke} aria-hidden="true">
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .6 3.5 2.6 3.5 5" />
  </svg>
);
export const Chevron = ({ dir }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" {...stroke} strokeWidth="2" aria-hidden="true" style={{ transform: dir === "l" ? "scaleX(-1)" : undefined }}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);
export const ArrowRight = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" {...stroke} aria-hidden="true">
    <path d="M4 12h16M14 6l6 6-6 6" />
  </svg>
);
export const CloseIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...stroke} strokeWidth="2" aria-hidden="true">
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
);
export const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke} strokeWidth="2.4" aria-hidden="true">
    <path className="check-path" d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
export const Ornament = () => (
  <span className="ornament" aria-hidden="true">
    <i />
    <b />
    <i />
  </span>
);
