import { useEffect, useMemo, useState } from "react";
import { useStore } from "../../store/StoreContext";
import { dishName, elapsedLabel, elapsedPill, fmtTime } from "../../store/utils";
import Star from "../../components/Star";
import { BrandMark } from "../../components/ui";
import "./kds.css";

const FILTERS = [
  { id: "active", name: "قيد التحضير" },
  { id: "ready", name: "جاهزة" },
  { id: "all", name: "الكل" },
];

export default function KDSApp() {
  const { state, setOrderStatus } = useStore();
  const [now, setNow] = useState(Date.now());
  const [filter, setFilter] = useState("active");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const dinein = useMemo(
    () =>
      state.orders
        .filter((o) => {
          if (o.type !== "dinein" || o.status === "delivered") return false;
          if (filter === "all") return true;
          if (filter === "ready") return o.status === "ready";
          return o.status === "sent" || o.status === "preparing";
        })
        .sort((a, b) => a.createdAt - b.createdAt),
    [state.orders, filter]
  );
  const takeaway = useMemo(
    () =>
      state.orders
        .filter((o) => {
          if (o.type !== "takeaway" || o.status === "delivered") return false;
          if (filter === "all") return true;
          if (filter === "ready") return o.status === "ready";
          return o.status === "sent" || o.status === "preparing";
        })
        .sort((a, b) => a.createdAt - b.createdAt),
    [state.orders, filter]
  );

  const readyCount = state.orders.filter((o) => o.status === "ready" && !o.delivered).length;

  return (
    <div className="kds">
      <header className="kds-head">
        <BrandMark sub="شاشة المطبخ" />
        <div className="kds-filters">
          {FILTERS.map((f) => (
            <button key={f.id} className={`chip ${filter === f.id ? "on" : ""}`} onClick={() => setFilter(f.id)}>
              {f.name}
              {f.id === "ready" && readyCount > 0 && <b style={{ color: "inherit" }}>({readyCount})</b>}
            </button>
          ))}
        </div>
        <div className="kds-clock" aria-live="off">
          <Star size={22} color="var(--nhas)" />
          {new Date(now).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit", hour12: false })}
          <small>{new Date().toLocaleDateString("ar-DZ", { weekday: "long", day: "numeric", month: "long" })}</small>
        </div>
      </header>

      <div className="kds-body">
        <section className="kds-zone kds-zone-dinein">
          <div className="kds-zone-head">
            <h2>
              <Star size={20} color="#fff" />
              طاولات — الصالة
            </h2>
            <span className="cnt">{dinein.length}</span>
          </div>
          <div className="kds-zone-body">
            {dinein.length === 0 && <div className="kds-empty">لا طلبات طاولة حالياً</div>}
            {dinein.map((o) => (
              <KdsCard key={o.id} order={o} now={now} setOrderStatus={setOrderStatus} />
            ))}
          </div>
        </section>

        <section className="kds-zone kds-zone-take">
          <div className="kds-zone-head">
            <h2>
              <Star size={20} color="#fff" />
              إمبورتر — لأخذها
            </h2>
            <span className="cnt">{takeaway.length}</span>
          </div>
          <div className="kds-zone-body">
            {takeaway.length === 0 && <div className="kds-empty">لا طلبات إمبورتر حالياً</div>}
            {takeaway.map((o) => (
              <KdsCard key={o.id} order={o} now={now} setOrderStatus={setOrderStatus} />
            ))}
          </div>
        </section>
      </div>

      {readyCount > 0 && (
        <div style={{ position: "fixed", bottom: 18, right: 22, display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span className="kds-ready-hint pulse">
            <Star size={14} color="var(--naanaa)" />
            {readyCount} طلب جاهز للتسليم
          </span>
        </div>
      )}
    </div>
  );
}

function KdsCard({ order, now, setOrderStatus }) {
  const { state } = useStore();
  const s = Math.max(0, Math.floor((now - order.createdAt) / 1000));
  const pill = elapsedPill(s);
  const isReady = order.status === "ready";
  const isSent = order.status === "sent";
  const who = order.type === "dinein"
    ? (order.tableId || "").replace("t", "")
    : order.takeaway?.name || `إمبورتر ${order.no}`;

  return (
    <article className={`kds-card ${isReady ? "ready-card" : pill === "felfel" ? "late" : pill === "zaafran" ? "aging" : ""}`}>
      <div className="kds-id">
        <div className="who">
          <span className="kds-tableno">
            <Star size={30} color="#fff" className="watermark" filled={false} />
            <span className={isReady ? "star-ready" : ""}>{who}</span>
          </span>
          <span className="meta">
            <b>طلب {order.no}</b>
            <span>{order.type === "dinein" ? "طاولة" : "إمبورتر"} · ورد {fmtTime(order.createdAt)}</span>
          </span>
        </div>
        <span className={`kds-timer ${pill}`}>{elapsedLabel(order.createdAt, now)}</span>
      </div>

      <div className="kds-items">
        {order.items.map((it) => (
          <div className="kds-item" key={it.dishId}>
            <span className="qty">×{it.qty}</span>
            <span className="nm">
              {dishName(state.dishes, it.dishId)}
              {it.note && <div className="nt">* {it.note}</div>}
            </span>
          </div>
        ))}
      </div>

      <div className="kds-actions">
        <button
          className={`kds-btn kds-btn-start ${!isSent ? "on" : ""}`}
          disabled={!isSent}
          onClick={() => setOrderStatus(order.id, "preparing")}
        >
          {isSent ? "بدء التحضير" : "قيد التحضير"}
        </button>
        <button
          className={`kds-btn kds-btn-ready ${isReady ? "on" : ""}`}
          onClick={() => setOrderStatus(order.id, isReady ? "preparing" : "ready")}
        >
          <Star size={18} color="currentColor" />
          {isReady ? "جاهز ✓" : "جاهز"}
        </button>
      </div>
    </article>
  );
}