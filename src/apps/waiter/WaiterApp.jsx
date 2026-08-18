import { useMemo, useState } from "react";
import { useStore } from "../../store/StoreContext";
import { dishName, fmtDZD, fmtTime, orderTotal } from "../../store/utils";
import Star from "../../components/Star";
import Login from "../../components/Login";
import { BrandMark, Modal, StatusChip } from "../../components/ui";
import "./waiter.css";

export default function WaiterApp() {
  const store = useStore();
  const { user } = store;

  if (!user || user.role !== "waiter") return <Login title="تطبيق النادل" />;
  return <WaiterHome />;
}

function WaiterHome() {
  const store = useStore();
  const { state, tableState, openSessions, user } = store;
  const [sel, setSel] = useState(null);
  const [opening, setOpening] = useState(null);

  const active = useMemo(
    () =>
      state.tables
        .map((t) => ({ t, st: tableState(t.id) }))
        .filter((x) => x.st.status !== "free")
        .sort((a, b) => openSessions.find((s) => s.tableId === a.t.id)?.openedAt - openSessions.find((s) => s.tableId === b.t.id)?.openedAt),
    [state.tables, tableState, openSessions]
  );
  const free = state.tables.filter((t) => tableState(t.id).status === "free");

  return (
    <div className="waiter">
      <header className="waiter-top">
        <BrandMark sub="النادل" />
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="pill pill-bhar">
            <Star size={13} />
            {user.name}
          </span>
          <button className="pill pill-ghost" onClick={store.logout}>خروج</button>
        </div>
      </header>

      <div className="waiter-body">
        <div className="waiter-section">
          <Star size={16} color="var(--nhas)" />
          <h2>طاولاتك قيد الخدمة</h2>
          <span className="line" />
        </div>
        {active.length === 0 && (
          <div className="card" style={{ padding: 28, textAlign: "center", color: "var(--fham-3)", fontWeight: 700 }}>
            لا توجد جلسات نشطة الآن
          </div>
        )}
        <div className="tbl-grid">
          {active.map(({ t, st }) => (
            <button key={t.id} className="tbl-card" onClick={() => setSel(t.id)}>
              <div className={`tbl-head ${st.status}`}>
                <span className="tbl-no">{t.name.replace("طاولة ", "")}</span>
                <Star size={16} color="#fff" />
              </div>
              <div className="tbl-foot">
                <span className="tbl-state">
                  {st.status === "review" && <span className="pulse-pill pulse">طلب جديد</span>}
                  {st.status === "busy" && <span className="pill pill-bhar">جلسة نشطة</span>}
                  <span style={{ color: "var(--fham-3)", fontWeight: 500 }}>منذ {rel(st.session?.openedAt)}</span>
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="waiter-section">
          <Star size={16} color="var(--nhas)" />
          <h2>طاولات متاحة</h2>
          <span className="line" />
        </div>
        <div className="tbl-grid">
          {free.map((t) => (
            <button key={t.id} className="tbl-card" onClick={() => setOpening(t)}>
              <div className="tbl-head free">
                <span className="tbl-no">{t.name.replace("طاولة ", "")}</span>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{t.seats} مقاعد</span>
              </div>
              <div className="tbl-foot">
                <span className="tbl-state">
                  <span className="dot" style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--naanaa)" }} />
                  متاحة
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {opening && (
        <Modal open onClose={() => setOpening(null)} title={`فتح جلسة — ${opening.name}`}>
          <p style={{ color: "var(--fham-2)" }}>تفتح هذه الطاولة الآن؟ سيُسجَّل وقت الجلسة ومسؤوليتها لك.</p>
          <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setOpening(null)}>إلغاء</button>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={() => {
                store.openSession(opening.id, user.id);
                setOpening(null);
                setSel(opening.id);
              }}
            >
              <Star size={15} color="#fff" /> افتح الطاولة
            </button>
          </div>
        </Modal>
      )}

      {sel && <TableDetail tableId={sel} onBack={() => setSel(null)} />}
    </div>
  );
}

function rel(ts) {
  if (!ts) return "";
  const m = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (m < 1) return "الآن";
  if (m < 60) return `${m} د`;
  return `${Math.floor(m / 60)}س ${m % 60}د`;
}

function TableDetail({ tableId, onBack }) {
  const store = useStore();
  const { state, tableOrders, tableState, user } = store;
  const [checkout, setCheckout] = useState(false);
  const [paid, setPaid] = useState(null);

  const table = state.tables.find((t) => t.id === tableId);
  const { status, session } = tableState(tableId);
  const orders = tableOrders(tableId).filter((o) => o.status !== "delivered");
  const total = orders.reduce((a, o) => a + orderTotal(o, state.dishes), 0);
  const items = orders.reduce((acc, o) => {
    o.items.forEach((it) => {
      const k = it.dishId + (it.note ? "|" + it.note : "");
      if (!acc[k]) acc[k] = { ...it, dishId0: it.dishId, qty: 0 };
      acc[k].qty += it.qty;
    });
    return acc;
  }, {});

  if (paid) {
    return (
      <Modal open onClose={onBack} title="">
        <div style={{ textAlign: "center", padding: "10px 0 6px" }}>
          <Star size={72} color="var(--naanaa)" className="pulse" />
          <h2 style={{ marginTop: 16 }}>تم تسديد الجلسة {paid.total ? "" : ""}</h2>
          <div className="done-no" style={{ justifyContent: "center", marginTop: 14 }}>
            المجموع <b>{fmtDZD(paid.total)}</b>
          </div>
          <p style={{ color: "var(--fham-3)", marginTop: 12 }}>أصبحت {table.name} متاحة الآن.</p>
          <button className="btn btn-primary btn-block" style={{ marginTop: 18 }} onClick={onBack}>
            العودة للطاولات
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <div className="tab-det fade-in" style={{ maxWidth: 720, margin: "0 auto", padding: "20px 18px 40px" }}>
      <button onClick={onBack} style={{ fontWeight: 700, color: "var(--bhar)", fontSize: 15, marginBottom: 14 }}>
        → العودة للطاولات
      </button>
      <div className="tab-det-head">
        <span className="tab-det-no">
          <Star size={26} color="#fff" className="watermark" filled={false} />
          <span>{tableId.replace("t", "")}</span>
        </span>
        <div>
          <h1 style={{ fontSize: 24 }}>{table.name}</h1>
          <div className="tab-det-open">
            افتتحت {fmtTime(session?.openedAt)} · {table.seats} مقاعد · {table.area}
          </div>
          <span style={{ marginTop: 6, display: "inline-block" }}>
            {status === "review" ? <StatusChip status="sent" /> : <StatusChip status="preparing" />}
          </span>
        </div>
      </div>

      {orders.length === 0 && (
        <div className="card" style={{ padding: 30, textAlign: "center", color: "var(--fham-3)", fontWeight: 700 }}>
          لم تُسجَّل طلبات بعد
        </div>
      )}
      {orders.map((o) => (
        <div className="card waiter-order" key={o.id}>
          <div className="wo-head">
            <span className="wo-no">طلب رقم {o.no}</span>
            <span className="wo-time">{fmtTime(o.createdAt)} {o.channel === "customer" ? "· الزبون" : "· النادل"}</span>
          </div>
          <div className="wo-items">
            {o.items.map((it, i) => (
              <div className="wo-item" key={i}>
                <span className="nm">
                  {dishName(state.dishes, it.dishId)}
                  {it.note && <span className="nt">* {it.note}</span>}
                </span>
                <span className="qty">×{it.qty}</span>
              </div>
            ))}
          </div>
          {o.status === "sent" && (
            <button className="btn btn-copper btn-block" style={{ marginTop: 12, minHeight: 52 }} onClick={() => store.setOrderStatus(o.id, "preparing")}>
              <Star size={15} color="#fff" />
              تأكد الطلب وأرسله للمطبخ
            </button>
          )}
          {o.status === "ready" && (
            <span style={{ marginTop: 12, display: "inline-flex" }}>
              <StatusChip status="ready" />
            </span>
          )}
        </div>
      ))}

      {orders.length > 0 && (
        <div className="waiter-totals">
          <div className="tr"><span>عدد الطلبات</span><span>{orders.length}</span></div>
          <div className="tr"><span>عدد الأطباق</span><span>{orders.reduce((a, o) => a + o.items.reduce((x, it) => x + it.qty, 0), 0)}</span></div>
          <div className="tr grand"><span>إجمالي الجلسة</span><span>{fmtDZD(total)}</span></div>
          <button className="btn btn-success btn-lg btn-block" style={{ marginTop: 14 }} onClick={() => setCheckout(true)}>
            <Star size={17} color="#fff" />
            تجهيز الفاتورة وإغلاق الجلسة
          </button>
        </div>
      )}

      {checkout && (
        <CheckoutModal
          table={table}
          items={Object.values(items)}
          total={total}
          onClose={() => setCheckout(false)}
          onConfirm={() => {
store.closeSession(session.id, user.id);
              setCheckout(false);
              setPaid({ total });
          }}
        />
      )}
    </div>
  );
}

function CheckoutModal({ table, items, total, onClose, onConfirm }) {
  const store = useStore();
  const { state } = store;

  return (
    <Modal open onClose={onClose} title={`فاتورة — ${table.name}`}>
      <p style={{ color: "var(--fham-3)", fontSize: 13, marginBottom: 10 }}>
        {new Date().toLocaleDateString("ar-DZ", { weekday: "long", day: "numeric", month: "long" })} · نقداً
      </p>
      <div className="cart-totals">
        {items.map((it) => {
          const d = state.dishes.find((x) => x.id === it.dishId0);
          return (
            <div className="tr" key={it.dishId0}>
              <span>{d?.name} × {it.qty}</span>
              <span>{fmtDZD((d?.price || 0) * it.qty)}</span>
            </div>
          );
        })}
        <div className="tr grand" style={{ border: "none", paddingTop: 8 }}>
          <span>المجموع</span>
          <span>{fmtDZD(total)}</span>
        </div>
      </div>
      <button className="btn btn-success btn-lg btn-block" style={{ marginTop: 16 }} onClick={onConfirm}>
        <Star size={17} color="#fff" />
        تأكيد الدفع نقداً · {fmtDZD(total)}
      </button>
      <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={onClose}>إلغاء</button>
    </Modal>
  );
}