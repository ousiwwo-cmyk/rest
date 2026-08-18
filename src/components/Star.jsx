function starPoints(outer, inner, points = 8) {
  const step = Math.PI / points;
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = i * step - Math.PI / 2;
    pts.push(`${(Math.cos(a) * r).toFixed(4)},${(Math.sin(a) * r).toFixed(4)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

const POINTS_EXT = starPoints(1, 0.5);
const POINTS_MID = starPoints(0.62, 0.31);

export default function Star({
  size = 24,
  color = "var(--nhas)",
  filled = true,
  className = "",
  style,
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-1.1 -1.1 2.2 2.2"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {filled ? (
        <path d={POINTS_EXT} fill={color} />
      ) : (
        <>
          <path d={POINTS_EXT} fill="none" stroke={color} strokeWidth="0.09" />
          <path d={POINTS_MID} fill={color } opacity="0.35" />
        </>
      )}
    </svg>
  );
}

export { POINTS_EXT };