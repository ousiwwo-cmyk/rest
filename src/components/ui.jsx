import { useEffect } from "react";
import Star from "./Star";

export function BrandMark({ sub }) {
  return (
    <span className="brandmark">
      <Star size={22} />
      القصبة
      {sub && <span style={{ color: "var(--fham-2)", fontWeight: 500, fontSize: 14 }}>· {sub}</span>}
    </span>
  );
}

export function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="sheet-wrap fade-in" role="dialog" aria-modal="true">
      <div className="sheet-mask" onClick={onClose} />
      <div className="sheet fade-up">
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="sheet-x" onClick={onClose} aria-label="إغلاق">✕</button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="sheet-wrap fade-in" role="dialog" aria-modal="true">
      <div className="sheet-mask" onClick={onClose} />
      <div className={`modal fade-up ${wide ? "modal-wide" : ""}`}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="sheet-x" onClick={onClose} aria-label="إغلاق">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function StatusChip({ status }) {
  const meta = {
    sent: { pill: "pill-zaafran", label: "وصل للمطبخ", dot: "zaafran" },
    preparing: { pill: "pill-bhar", label: "قيد التحضير", dot: "bhar" },
    ready: { pill: "pill-naanaa", label: "جاهز", dot: "naanaa" },
    delivered: { pill: "pill-ghost", label: "سلّم", dot: "fham" },
  }[status] || { pill: "pill-ghost", label: status, dot: "fham" };

  return (
    <span className={`pill ${meta.pill}`}>
      <span className="dot" style={{ background: `var(--${meta.dot})` }} />
      {meta.label}
    </span>
  );
}

export function Rows({ items, total }) {
  return (
    <div className="rows">
      {items.map((it, i) => (
        <div className="row-item" key={i}>
          <div className="row-dots" aria-hidden="true">
            <Star size={14} color="var(--bhar-line)" filled={false} />
            <span className="dots-line" />
          </div>
          <span className="row-txt">{it}</span>
        </div>
      ))}
      {total !== undefined && <div className="row-item row-total">{total}</div>}
    </div>
  );
}