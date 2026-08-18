import { useMemo, useState } from "react";
import { useStore } from "../../store/StoreContext";
import { dishName, fmtDZD, orderTotal } from "../../store/utils";
import Star from "../../components/Star";
import DishArt from "../../components/DishArt";
import Login from "../../components/Login";
import { BrandMark, Modal, StatusChip } from "../../components/ui";
import "./cashier.css";

export default function CashierApp() {
  const store = useStore();
  const { user } = store;
  if (!user || user.role !== "cashier") return <Login title="واجهة الكاشير" />;
  return <CashierHome />;
}

function CashierHome() {
  const store = useStore();
  const [tab, setTab] = useState("pos");

  return (
    <div className="cashier">
      <div className="cashier-top">
        <BrandMark sub="الكاشير" />
        <div className="cashier-tabs">
          <button className={tab === "pos" ? "on" : ""} onClick={() => setTab("pos")}>طلب إمبورتر</button>
          <button className={tab === "tables" ? "on" : ""} onClick={() => setTab("tables")}>حسابات الطاولات</button>
        </div>
        <div className="user">
          <span className="pill" style={{ background: "rgba(255,255,255,0.14)", color: "#fff" }}>{store.user.name}</span>
          <button className="pill pill-ghost" style={{ background: "#fff" }} onClick={store.logout}>خروج</button>
        </div>
      </div>
      {tab === "pos" ? <PosScreen /> : <TablesScreen />}
    </div>
  );
}

function TablesScreen() {
  const store = useStore();
  const { state, tableState, user } = store;
  const [sel, setSel] = useState(null);
  const busy = state.tables
    .map((t) => ({ t, st: tableState(t.id) }))
    .filter((x) => x.st.status !== "free");

  return (
    <div className="pos-wrap">
      <section>
        {busy.length === 0 && (
          <div className="card" style={{ padding: 34, textAlign: "center", color: "var(--fham-3)", fontWeight: 700 }}>
            لا طاولات مفتوحة حالياً
          </div>
        )}
        <div className="cs-tbl-grid">
          {busy.map(({ t, st }) => {
            const { total, items } = tallyTable(state.orders.filter((o) => o.tableId === t.id && o.status !== "delivered"), state.dishes);
            return (
              <button key={t.id} className="cs-tbl" onClick={() => setSel(t.id)}>
                <div className={`cs-tbl-head ${st.status}`}>
                  <span className="cs-tbl-no">{t.name.replace("طاولة ", "")}</span>
                  <Star size={15} color="#fff" />
                </div>
                <div className="cs-tbl-foot">
                  <span className="cs-tbl-state">
                    {st.status === "review" && <span className="pulse-pill pulse">طلب جديد</span>}
                    {st.status === "busy" && <span className="pill pill-bhar">جلسة نشطة</span>}
                  </span>
                  <div className="cs-tbl-tally">
                    <span className="cnt">{items.reduce((a, i) => a + i.qty, 0)} أطباق</span>
                    <b>{fmtDZD(total)}</b>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <aside className="pos-order">
        <h2>
          <Star size={17} color="var(--nhas)" />
          تسوية الطاولات
        </h2>
        <p style={{ color: "var(--fham-3)", fontSize: 14, fontWeight: 700, padding: "8px 0 2px" }}>
          اختر الطاولة لمراجعة فاتورتها وتحصيل النقدية.
        </p>
        <div className="card" style={{ padding: 16, marginTop: 10 }}>
          <div className="tr"><span>طاولات مفتوحة</span><b>{busy.length}</b></div>
          <div className="tr" style={{ marginTop: 4 }}>
            <span>إجمالي الفواتير</span>
            <b style={{ color: "var(--bhar)" }}>
              {fmtDZD(busy.reduce((a, x) => {
                const o = state.orders.filter((y) => y.tableId === x.t.id && y.status !== "delivered");
                return a + o.reduce((s, od) => s + orderTotal(od, state.dishes), 0);
              }, 0))}
            </b>
          </div>
        </div>
        <p style={{ color: "var(--fham-3)", fontSize: 12.5, marginTop: 12, lineHeight: 1.8 }}>
          بعد التسوية تُغلق الجلسة وتُحسب العملية في تقارير المدير تلقائياً (الكاشير: {user.name}).
        </p>
      </aside>

      {sel && <TableSettleModal tableId={sel} onClose={() => setSel(null)} />}
    </div>
  );
}

function tallyTable(orders, dishes) {
  const items = orders.reduce((acc, o) => {
    o.items.forEach((it) => {
      const k = it.dishId + (it.note ? "|" + it.note : "");
      const d = dishes.find((x) => x.id === it.dishId);
      if (!acc[k]) acc[k] = { name: d?.name, price: d?.price || 0, qty: 0 };
      acc[k].qty += it.qty;
    });
    return acc;
  }, {});
  return { total: orders.reduce((a, o) => a + orderTotal(o, dishes), 0), items: Object.values(items) };
}

function TableSettleModal({ tableId, onClose }) {
  const store = useStore();
  const { state, tableState, user } = store;
  const [done, setDone] = useState(false);
  const table = state.tables.find((t) => t.id === tableId);
  const { status, session } = tableState(tableId);
  const { total, items } = tallyTable(state.orders.filter((o) => o.tableId === tableId && o.status !== "delivered"), state.dishes);

  if (done) {
    return (
      <Modal open onClose={onClose}>
        <div style={{ textAlign: "center", padding: "10px 0 6px" }}>
          <Star size={72} color="var(--naanaa)" className="pulse" />
          <h2 style={{ marginTop: 16 }}>تم تحصيل الفاتورة</h2>
          <div className="done-no" style={{ justifyContent: "center", marginTop: 14 }}>
            المجموع <b>{fmtDZD(total)}</b>
          </div>
          <p style={{ color: "var(--fham-3)", marginTop: 12 }}>أصبحت {table?.name} متاحة الآن.</p>
          <button className="btn btn-primary btn-block" style={{ marginTop: 18 }} onClick={onClose}>العودة للحسابات</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} title={`تسوية — ${table?.name}`}>
      <p style={{ color: "var(--fham-3)", fontSize: 13, marginBottom: 10 }}>
        {status === "review" ? "بانتظار تأكيد النادل في المطبخ" : "جلسة نشطة"} · فتحت {session ? new Date(session.openedAt).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" }) : ""}
      </p>
      {items.length === 0 ? (
        <p style={{ textAlign: "center", color: "var(--fham-3)", fontWeight: 700, padding: 10 }}>لم تُسجَّل طلبات بعد</p>
      ) : (
        <div className="cart-totals">
          {items.map((it) => (
            <div className="tr" key={it.name}>
              <span>{it.name} × {it.qty}</span>
              <span>{fmtDZD(it.price * it.qty)}</span>
            </div>
          ))}
          <div className="tr grand" style={{ border: "none", paddingTop: 8 }}>
            <span>الإجمالي</span>
            <span>{fmtDZD(total)}</span>
          </div>
        </div>
      )}
      {items.length > 0 && (
        <button className="btn btn-success btn-lg btn-block" style={{ marginTop: 16 }} onClick={() => { store.closeSession(session.id, user.id); setDone(true); }}>
          <Star size={17} color="#fff" />
          تحصيل نقداً · {fmtDZD(total)}
        </button>
      )}
      <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={onClose}>إلغاء</button>
    </Modal>
  );
}

function PosScreen() {
  const store = useStore();
  const { state } = store;
  const [cat, setCat] = useState("all");
  const [order, setOrder] = useState([]);
  const [custName, setCustName] = useState("");
  const [receipt, setReceipt] = useState(null);

  const cats = [{ id: "all", name: "الكل" }, ...state.categories];
  const items = useMemo(
    () => (cat === "all" ? state.dishes : state.dishes.filter((d) => d.cat === cat)),
    [cat, state.dishes]
  );
  const total = order.reduce((a, it) => a + (state.dishes.find((d) => d.id === it.dishId)?.price || 0) * it.qty, 0);

  const add = (dishId) => {
    setOrder((o) => {
      const ex = o.find((i) => i.dishId === dishId);
      if (ex) return o.map((i) => (i.dishId === dishId ? { ...i, qty: i.qty + 1 } : i));
      return [...o, { dishId, qty: 1 }];
    });
  };
  const setQty = (dishId, qty) => setOrder((o) => (qty <= 0 ? o.filter((i) => i.dishId !== dishId) : o.map((i) => (i.dishId === dishId ? { ...i, qty } : i))));

  const issue = () => {
    if (!order.length) return;
    const o = store.placeTakeawayOrder(order.map((i) => ({ dishId: i.dishId, qty: i.qty, note: "" })), custName.trim() || "زبون الكاشير", "cashier");
    setReceipt({ order: o, total: o.items.reduce((a, it) => a + (state.dishes.find((d) => d.id === it.dishId)?.price || 0) * it.qty, 0) });
    setOrder([]);
  };

  return (
    <div className="pos-wrap">
      <section>
        <div className="pos-cats">
          {cats.map((c) => (
            <button key={c.id} className={`chip ${cat === c.id ? "on" : ""}`} onClick={() => setCat(c.id)}>{c.name}</button>
          ))}
        </div>
        <div className="pos-grid">
          {items.map((d) => (
            <button key={d.id} className={`pos-tile ${d.avail ? "" : "na"}`} onClick={() => d.avail && add(d.id)}>
              <DishArt art={d.art} className="art" />
              <div className="tt-body">
                <div className="tt-name">{d.name}</div>
                <div className="tt-tail">
                  <span className="tt-price">{fmtDZD(d.price)}</span>
                  <span className="tt-add">+</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <aside className="pos-order">
        <h2>
          <Star size={17} color="var(--nhas)" />
          طلب إمبورتر
        </h2>
        <div className="field" style={{ marginBottom: 10 }}>
          <input className="input" style={{ minHeight: 44 }} placeholder="اسم الزبون (اختياري)" value={custName} onChange={(e) => setCustName(e.target.value)} />
        </div>
        {order.length === 0 ? (
          <p style={{ color: "var(--fham-3)", fontSize: 14, textAlign: "center", padding: "20px 0", fontWeight: 700 }}>
            اضغط على الأطباق لإضافتها بسرعة
          </p>
        ) : (
          <>
            {order.map((it) => {
              const d = state.dishes.find((x) => x.id === it.dishId);
              return (
                <div className="pos-line" key={it.dishId}>
                  <span className="nm">{d?.name}</span>
                  <div className="stepper">
                    <button className="stepper-minus" onClick={() => setQty(it.dishId, it.qty - 1)}>−</button>
                    <span className="qty">{it.qty}</span>
                    <button onClick={() => setQty(it.dishId, it.qty + 1)}>+</button>
                  </div>
                  <span className="ln-price">{fmtDZD((d?.price || 0) * it.qty)}</span>
                </div>
              );
            })}
            <div className="pos-total">
              <div className="tr"><span>عدد الأطباق</span><span>{order.reduce((a, i) => a + i.qty, 0)}</span></div>
              <div className="tr grand"><span>الإجمالي</span><span>{fmtDZD(total)}</span></div>
              <button className="btn btn-primary btn-big btn-block" style={{ marginTop: 14 }} onClick={issue}>
                <Star size={18} color="#fff" />
                إصدار الفاتورة
              </button>
            </div>
          </>
        )}

        <DeliveryList />
      </aside>

      {receipt && <ReceiptModal data={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}

function DeliveryList() {
  const store = useStore();
  const { state, user } = store;
  const pending = state.orders
    .filter((o) => o.type === "takeaway" && o.channel === "cashier" && o.status !== "delivered")
    .sort((a, b) => a.createdAt - b.createdAt);

  return (
    <div style={{ marginTop: 18 }}>
      <h3 style={{ fontSize: 15, display: "flex", alignItems: "center", gap: 8, color: "var(--fham-2)" }}>
        <Star size={14} color="var(--naanaa)" />
        بانتظار التسليم
      </h3>
      {pending.length === 0 && <p style={{ color: "var(--fham-3)", fontSize: 13 }}>لا طلبات معلقة.</p>}
      {pending.map((o) => (
        <div className="card pending-card" key={o.id}>
          <div className="ph">
            <span className="p-no">طلب {o.no} · {o.takeaway?.name}</span>
            <StatusChip status={o.status} />
          </div>
          <div style={{ fontSize: 13, color: "var(--fham-3)", marginTop: 4 }}>
            {o.items.map((it) => `${dishName(state.dishes, it.dishId)} ×${it.qty}`).join("، ")}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <b style={{ color: "var(--bhar)" }}>{fmtDZD(orderTotal(o, state.dishes))}</b>
            {o.status === "ready" && (
              <button className="btn btn-success" style={{ minHeight: 46 }} onClick={() => store.settleTakeaway(o.id, user.id)}>
                <Star size={15} color="#fff" /> دفع · تسليم
              </button>
            )}
            {o.status !== "ready" && o.status !== "sent" && (
              <button className="btn btn-ghost" style={{ minHeight: 46 }}>في المطبخ</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function ReceiptModal({ data, onClose }) {
  const store = useStore();
  const { state } = store;
  const o = data.order;

  return (
    <Modal open onClose={onClose} title="الفاتورة" wide>
      <div className="receipt" style={{ border: "1px dashed #bbb", borderRadius: 12, overflow: "hidden", maxWidth: 420, margin: "0 auto" }}>
        <div className="receipt-body">
          <div className="r-head">
            <h3>
              <Star size={16} color="var(--nhas)" />
              القصبة
            </h3>
            <p>فرع المدينة العتيقة · الوصايا</p>
          </div>
          <div className="r-meta">
            <div className="r-row"><span>فاتورة</span><b>#{o.no}</b></div>
            <div className="r-row"><span>الزبون</span><span>{o.takeaway?.name}</span></div>
            <div className="r-row"><span>التاريخ</span><span>{new Date().toLocaleString("ar-DZ", { dateStyle: "short", timeStyle: "short" })}</span></div>
            <div className="r-row"><span>الكاشير</span><span>{store.user.name}</span></div>
            <div className="r-row"><span>الطريقة</span><span>نقداً عند التسليم</span></div>
          </div>
          <div className="r-items">
            {o.items.map((it) => {
              const d = state.dishes.find((x) => x.id === it.dishId);
              return (
                <div className="r-item" key={it.dishId}>
                  <span className="n">{d?.name} × {it.qty}</span>
                  <span>{fmtDZD((d?.price || 0) * it.qty)}</span>
                </div>
              );
            })}
          </div>
          <div className="r-total">
            <span>الإجمالي</span><span>{fmtDZD(data.total)}</span>
          </div>
          <div className="r-foot">أُرسل طلبك للمطبخ — يتوفر عند المنضدة.</div>
        </div>
      </div>
      <div style={{ maxWidth: 420, margin: "14px auto 0", display: "flex", gap: 10 }}>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => window.print()}>طباعة الفاتورة</button>
        <button className="btn btn-success" style={{ flex: 1 }} onClick={onClose}>حسناً</button>
      </div>
    </Modal>
  );
}