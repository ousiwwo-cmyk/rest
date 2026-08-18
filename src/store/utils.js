let uidSeq = 100;
export const uid = (p = "id") => `${p}${Date.now().toString(36)}${(uidSeq++).toString(36)}`;

export const fmtDZD = (n) => `${Number(n).toLocaleString("fr-FR")} دج`;

export const fmtTime = (ts) =>
  new Date(ts).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit", hour12: false });

export function elapsedLabel(ts, now) {
  const s = Math.max(0, Math.floor((now - ts) / 1000));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m === 0) return `${sec}ث`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function elapsedPill(s) {
  if (s < 5 * 60) return "naanaa";
  if (s < 10 * 60) return "zaafran";
  return "felfel";
}

export const orderTotal = (order, dishes) =>
  order.items.reduce(
    (sum, it) => sum + (dishes.find((d) => d.id === it.dishId)?.price || 0) * it.qty,
    0
  );

export const dishName = (dishes, id) => dishes.find((d) => d.id === id)?.name || id;

export const ORDER_FLOW = ["sent", "preparing", "ready"];

export const STATUS_META = {
  sent: { label: "وصل للمطبخ", pill: "pill-zaafran", color: "zaafran" },
  preparing: { label: "قيد التحضير", pill: "pill-bhar", color: "bhar" },
  ready: { label: "جاهز", pill: "pill-naanaa", color: "naanaa" },
  delivered: { label: "سلّم", pill: "pill-ghost", color: "fham" },
};

export function progressForSlot(from, to) {
  const idx = { sent: 1, preparing: 2, ready: 3 };
  return { from: idx[from] || 1, to: idx[to] || 1 };
}