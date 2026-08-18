import { useId } from "react";

function Defs() {
  const id = useId().replace(/:/g, "");
  return {
    id,
    bg: `url(#plate-${id})`,
    plateId: `plate-${id}`,
  };
}

function Plate({ children, bg }) {
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <svg viewBox="0 0 120 120" width="100%" height="100%" role="img" aria-hidden="true">
        <defs>
          <radialGradient id={bg.plateId} cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor="#fffdf2" />
            <stop offset="72%" stopColor="#efe6d0" />
            <stop offset="100%" stopColor="#e3d6b8" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="62" r="54" fill={bg.bg} stroke="#00000008" />
        {children}
      </svg>
    </div>
  );
}

const Couscous = () => {
  const bg = Defs();
  return (
    <Plate bg={bg}>
      <ellipse cx="60" cy="66" rx="30" ry="9" fill="#00000014" />
      <path d="M32 62 Q34 40 60 38 Q86 40 88 62 Q82 74 60 74 Q38 74 32 62Z" fill="#E7B85C" />
      <path d="M36 58 Q38 44 60 42 Q82 44 84 58 Q74 66 60 66 Q46 66 36 58Z" fill="#EFC979" />
      {[[38, 70], [45, 78], [60, 80], [74, 78], [82, 70], [52, 60], [68, 60], [60, 56], [60, 66]].map(
        ([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="#d09a3a" />
        )
      )}
      <path d="M44 50 Q60 44 76 50" stroke="#fff1c9" strokeWidth="3" fill="none" strokeLinecap="round" />
    </Plate>
  );
};

const Soup = () => {
  const bg = Defs();
  return (
    <Plate bg={bg}>
      <ellipse cx="60" cy="72" rx="30" ry="8" fill="#00000014" />
      <path d="M30 56 Q30 42 60 42 Q90 42 90 56 L84 84 Q80 92 60 92 Q40 92 36 84Z" fill="#F6EFDC" />
      <path d="M34 56 Q42 52 60 52 Q78 52 86 56 Q80 64 60 64 Q40 64 34 56Z" fill="#C44B34" />
      <circle cx="48" cy="58" r="4" fill="#8A2F20" />
      <circle cx="66" cy="60" r="3" fill="#8A2F20" />
      <circle cx="56" cy="63" r="2.4" fill="#5E7A4A" />
      <path d="M52 40 Q54 32 58 40 Q62 32 66 40" stroke="#b9c2b0" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M70 38 Q72 30 75 38" stroke="#b9c2b0" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.7" />
    </Plate>
  );
};

const Tajine = () => {
  const bg = Defs();
  return (
    <Plate bg={bg}>
      <ellipse cx="60" cy="78" rx="32" ry="8" fill="#00000014" />
      <path d="M34 74 L46 70 Q48 56 60 54 Q72 56 74 70 L86 74 Q88 78 78 78 L42 78 Q32 78 34 74Z" fill="#F3EBD8" />
      <path d="M60 40 Q60 38 60 38 M34 88 Q50 40 60 38 Q70 40 86 88 Q74 94 60 94 Q46 94 34 88Z" fill="#B0632C" />
      <path d="M60 42 Q50 44 44 52 Q46 44 51 44Z" fill="#FFF9EC" opacity="0.35" />
      <path d="M60 38 Q60 40 60 42 Q70 44 76 52 Q74 44 69 44Z" fill="#FFF9EC" opacity="0.2" />
    </Plate>
  );
};

const Grill = () => {
  const bg = Defs();
  return (
    <Plate bg={bg}>
      <ellipse cx="60" cy="74" rx="30" ry="8" fill="#00000014" />
      <path d="M40 66 Q54 44 76 56 Q84 62 84 74 Q60 88 40 74Z" fill="#A2482E" />
      <path d="M46 70 Q58 58 74 62" stroke="#7d3120" strokeWidth="3" strokeLinecap="round" fill="#2f2f2f" />
      <rect x="34" y="60" width="26" height="4" rx="2" fill="#6b4a2f" transform="rotate(-28 47 62)" />
      <rect x="62" y="66" width="26" height="4" rx="2" fill="#6b4a2f" transform="rotate(40 75 68)" />
      <circle cx="52" cy="58" r="5" fill="#6F3A22" />
      <circle cx="68" cy="62" r="4" fill="#6F3A22" />
      <circle cx="60" cy="53" r="4" fill="#7d4430" />
    </Plate>
  );
};

const Trad = () => {
  const bg = Defs();
  return (
    <Plate bg={bg}>
      <ellipse cx="60" cy="76" rx="30" ry="9" fill="#00000014" />
      <path d="M22 62 Q24 48 60 48 Q96 48 98 62 Q96 72 60 72 Q24 72 22 62Z" fill="#D99A4E" />
      <path d="M26 58 Q30 52 60 52 Q90 52 94 58 Q90 64 60 64 Q30 64 26 58Z" fill="#E8B45F" />
      <path d="M22 62 Q24 52 60 52 Q96 52 98 62 L98 66 Q60 76 22 66Z" fill="#C9823B" />
      {[30, 46, 62, 78, 90].map((x, i) => (
        <circle key={x} cx={x} cy={i % 2 ? 58 : 61} r="1.5" fill="#8a5620" />
      ))}
      <circle cx="60" cy="70" r="5" fill="#C9823B" />
    </Plate>
  );
};

const Drink = () => {
  const bg = Defs();
  return (
    <Plate bg={bg}>
      <ellipse cx="60" cy="76" rx="24" ry="7" fill="#00000014" />
      <path d="M38 40 L44 86 Q60 92 76 86 L82 40Z" fill="#E8E2D2" />
      <path d="M40 46 L80 46 L78 86 Q60 91 42 86Z" fill="#5E8F6A" />
      <path d="M42 54 Q60 48 78 54" stroke="#7FB287" strokeWidth="2" fill="none" />
      <path d="M44 62 Q60 56 76 62" stroke="#7FB287" strokeWidth="2" fill="none" />
      <path d="M48 40 Q56 26 64 40Q52 34 48 40Z" fill="#3E6B4E" />
      <circle cx="46" cy="42" r="2" fill="#2e4f3a" />
      <circle cx="56" cy="34" r="1.8" fill="#2e4f3a" />
      <path d="M84 46 L92 44" stroke="#5E8F6A" strokeWidth="3" strokeLinecap="round" />
      <path d="M85 50 L94 50" stroke="#5E8F6A" strokeWidth="3" strokeLinecap="round" />
    </Plate>
  );
};

const Dessert = () => {
  const bg = Defs();
  return (
    <Plate bg={bg}>
      <ellipse cx="60" cy="76" rx="30" ry="8" fill="#00000014" />
      <rect x="44" y="58" width="12" height="10" fill="#C9880E" transform="rotate(45 50 63)" />
      <rect x="58" y="56" width="12" height="10" fill="#D99A2C" transform="rotate(45 64 61)" />
      <rect x="72" y="60" width="12" height="10" fill="#B9780C" transform="rotate(45 78 65)" />
      <circle cx="50" cy="68" r="1.6" fill="#5C8A4E" />
      <circle cx="64" cy="66" r="1.6" fill="#5C8A4E" />
      <circle cx="76" cy="62" r="1.6" fill="#5C8A4E" />
      <path d="M40 78 Q60 86 80 78" stroke="#f0c66a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M52 74 L52 78" stroke="#f0c66a" strokeWidth="2" />
      <path d="M64 72 L64 78" stroke="#f0c66a" strokeWidth="2" />
    </Plate>
  );
};

const MAP = {
  soup: Soup,
  couscous: Couscous,
  tajine: Tajine,
  grill: Grill,
  trad: Trad,
  drink: Drink,
  dessert: Dessert,
};

export default function DishArt({ art = "trad", className = "", style }) {
  const C = MAP[art] || Trad;
  return (
    <div className={className} style={style}>
      <C />
    </div>
  );
}