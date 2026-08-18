import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { useStore } from "../../store/StoreContext";
import { fmtDZD, orderTotal, STATUS_META } from "../../store/utils";
import Star from "../../components/Star";
import DishArt from "../../components/DishArt";
import { Sheet, StatusChip } from "../../components/ui";
import "./customer.css";

function TableChip() {
  const { tableCtx } = useStore();
  return (
    <span className="cust-table-chip">
      <Star size={13} color="#fff" />
      {tableCtx ? `طاولة ${tableCtx.replace("t", "")}` : "إمبورتر"}
    </span>
  );
}

export default function CustomerApp() {
  const { tableId } = useParams();
  const store = useStore();
  const { state, setTableCtx, tableCtx } = store;
  const [view, setView] = useState("menu");
  const [activeCat, setActiveCat] = useState("all");
  const [openDish, setOpenDish] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [takeawayName, setTakeawayName] = useState("");
  const [showOrders, setShowOrders] = useState(false);

  useEffect(() => {
    setTableCtx(tableId === "takeaway" ? null : tableId || null);
  }, [tableId, setTableCtx]);

  const dishes = state.dishes;
  const cats = [
    { id: "all", name: "الكل" },
    ...state.categories,
  ];
  const list = useMemo(
    () => (activeCat === "all" ? dishes : dishes.filter((d) => d.cat === activeCat)),
    [activeCat, dishes]
  );

  const cartItems = Object.values(store.cart);
  const cartCount = cartItems.reduce((a, i) => a + i.qty, 0);
  const cartTotal = cartItems.reduce((a, i) => a + (dishes.find((d) => d.id === i.dishId)?.price || 0) * i.qty, 0);

  const activeOrder = useMemo(
    () =>
      lastOrder && store.state.orders.some((o) => o.id === lastOrder.id)
        ? store.state.orders.find((o) => o.id === lastOrder.id)
        : null,
    [lastOrder, store.state.orders]
  );

  const sendOrder = () => {
    if (!cartItems.length) return;
    const order = store.placeOrder(tableCtx, takeawayName);
    if (order) {
      setLastOrder(order);
      setView("done");
    }
  };

  if (view === "done" && activeOrder) {
    return (
      <div className="cust-phone fade-in">
        <div className="topbar">
          <TableChip />
          <span style={{ color: "var(--fham-3)", fontWeight: 700, fontSize: 13 }}>
            {new Date(activeOrder.createdAt).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
        <div className="done-wrap">
          <div className="done-star">
            <Star size={88} color="var(--nhas)" className="pulse" />
          </div>
          <h2 style={{ fontSize: 24 }}>طلبك متوجه للمطبخ</h2>
          <p style={{ color: "var(--fham-2)", marginTop: 8 }}>
            وصل طلبك إلى المطبخ، سيعود النادل في أقرب وقت.
          </p>
          <div className="done-no">
            <Star size={18} color="var(--nhas)" />
            رقم الطلب
            <b style={{ fontSize: 24 }}>{activeOrder.no}</b>
          </div>

          <div className="done-steps" aria-label="حالة الطلب">
            {["sent", "preparing", "ready"].map((s, i) => {
              const cur = STATUS_META[activeOrder.status]
                ? ["sent", "preparing", "ready"].indexOf(activeOrder.status)
                : -1;
              const on = i <= cur;
              return (
                <div key={s} style={{ display: "contents" }}>
                  {i > 0 && <div className={`step-conn ${on ? "on" : ""}`} />}
                  <div className={`step ${on ? (i < cur ? "done" : "on") : ""}`}>
                    <span className="sdot">
                      {i < cur ? "✓" : <Star size={12} color="currentColor" />}
                    </span>
                    {STATUS_META[s].label}
                  </div>
                </div>
              );
            })}
          </div>

          <StatusChip status={activeOrder.status} />
          <p style={{ color: "var(--fham-3)", fontSize: 13, marginTop: 10 }}>
            نتابع الطلب أيضاً في «طلباتي»
          </p>

          <div className="cart-totals" style={{ width: "100%", marginTop: 18 }}>
            {activeOrder.items.map((it) => {
              const dd = dishes.find((d) => d.id === it.dishId);
              return (
                <div className="tr" key={it.dishId}>
                  <span>{dd?.name} × {it.qty}</span>
                  <span>{fmtDZD((dd?.price || 0) * it.qty)}</span>
                </div>
              );
            })}
            <div className="tr grand">
              <span>الإجمالي</span>
              <span>{fmtDZD(orderTotal(activeOrder, dishes))}</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, width: "100%", marginTop: 20 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => { setView("menu"); store.clearCart(); }}>
              <Star size={16} />
              أضف طلباً آخر
            </button>
          </div>
          <button
            className="btn btn-soft btn-block"
            style={{ marginTop: 10 }}
            onClick={() => { setShowOrders(true); }}
          >
            عرض طلباتي في هذه الجلسة
          </button>
          <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => store.setTableCtx(null)}>
            طلب للإمبورتر
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cust">
      <div className="cust-phone">
        <header className="cust-top">
          <div className="cust-top-row">
            <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
              <Star size={22} />
              <span className="brandmark" style={{ fontSize: 19 }}>القصبة</span>
            </span>
            <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
              <button className="cust-orders-btn" onClick={() => setShowOrders(true)}>
                طلباتي
              </button>
              <TableChip />
            </span>
          </div>
        </header>

        <section className="hero">
          <h1>
            <Star size={22} color="#fff" />
            أهلًا وسهلاً
          </h1>
          <p>افتح القائمة، اطلب من قلب القصبة، ونحن في خدمتك.</p>
          <span className="hero-time">
            <Star size={11} color="#fff" />
            ساعات خدمة اليوم: 12:00 — 23:00
          </span>
        </section>

        <nav className="cust-cats" aria-label="التصنيفات">
          <div className="hscroll" style={{ paddingInline: 16 }}>
            {cats.map((c) => (
              <button key={c.id} className={`chip ${activeCat === c.id ? "on" : ""}`} onClick={() => setActiveCat(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        </nav>

        <main className="cust-list">
          {(activeCat === "all"
            ? state.categories.map((cat) => ({ cat, items: dishes.filter((d) => d.cat === cat.id) }))
            : [{ cat: cats.find((c) => c.id === activeCat), items: list }]
          ).map(({ cat, items }) => (
            <section key={cat.id}>
              <div className="cust-sec">
                <Star size={16} color="var(--nhas)" />
                <h2>{cat.name}</h2>
                <span className="line" />
              </div>
              <div className="dish-grid">
                {items.map((d) => (
                  <button className={`dish-card ${d.avail ? "" : "na"}`} key={d.id} onClick={() => setOpenDish(d)}>
                    <DishArt art={d.art} className="dish-art" />
                    <div className="dish-card-body">
                      <h3>{d.name}</h3>
                      <div className="dish-price">
                        <span className="prix">{fmtDZD(d.price)}</span>
                        <Star size={14} color="var(--nhas-line)" filled={false} />
                      </div>
                      {!d.avail && <span className="unavail">غير متوفر حالياً</span>}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </main>

        {cartCount > 0 && (
          <div className="cart-bar fade-up">
            <div className="cart-bar-inner">
              <span className="cart-icon">
                <Star size={20} color="#fff" />
                <span className="cart-count">{cartCount}</span>
              </span>
              <div className="cart-txt">
                <div className="c-words">في سلتك</div>
                <div className="c-total">{fmtDZD(cartTotal)}</div>
              </div>
              <button className="cart-cta" onClick={() => setView("cart")}>
                مراجعة السلة
              </button>
            </div>
          </div>
        )}
      </div>

      <DishSheet openDish={openDish} onClose={() => setOpenDish(null)} />

      {view === "cart" && (
        <CartView
          items={cartItems}
          dishes={dishes}
          tableCtx={tableCtx}
          takeawayName={takeawayName}
          setTakeawayName={setTakeawayName}
          onSend={sendOrder}
          onBack={() => setView("menu")}
        />
      )}

      <OrdersView open={showOrders} onClose={() => setShowOrders(false)} />
    </div>
  );
}

function DishSheet({ openDish, onClose }) {
  const store = useStore();
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const d = openDish;

  useEffect(() => {
    setQty(1);
    setNote("");
  }, [d]);

  return (
    <Sheet open={!!d} onClose={onClose} title={d?.name}>
      {d && (
        <>
          <div className="dish-sheet-hero" style={{ opacity: d.avail ? 1 : 0.55 }}>
            <DishArt art={d.art} className="dish-art-wrap" />
          </div>
          <div className="dish-sheet-body">
            <h2>
              {d.name}
              <Star size={18} color="var(--nhas)" />
            </h2>
            <div className="desc">{d.desc}</div>
            {!d.avail && (
              <p className="unavail" style={{ marginTop: 10, display: "inline-flex" }}>غير متوفر حالياً</p>
            )}
            <div className="dish-sheet-controls">
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--fham-2)" }}>الكمية</span>
              <div className="stepper">
                <button className="stepper-minus" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="إنقاص">−</button>
                <span className="qty">{qty}</span>
                <button onClick={() => setQty((q) => q + 1)} aria-label="زيادة">+</button>
              </div>
            </div>
            <div className="field" style={{ marginTop: 14 }}>
              <label htmlFor="dish-note">ملاحظة (اختياري)</label>
              <textarea
                id="dish-note"
                className="textarea"
                placeholder="مثال: بدون بصل، مشوي ناشف، مقسوم على اثنين…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <button
              className="btn btn-primary btn-lg btn-block dish-sheet-add"
              disabled={!d.avail}
              onClick={() => {
                if (d.avail) {
                  store.addToCart(d.id, qty, note.trim());
                  onClose();
                }
              }}
            >
              أضف إلى السلة · {fmtDZD(d.price * qty)}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

function CartView({ items, dishes, tableCtx, takeawayName, setTakeawayName, onSend, onBack }) {
  const store = useStore();
  const total = items.reduce((a, i) => a + (dishes.find((d) => d.id === i.dishId)?.price || 0) * i.qty, 0);

  return (
    <div className="cust-phone cart-view fade-in">
      <div className="topbar">
        <button onClick={onBack} style={{ fontWeight: 700, color: "var(--bhar)", fontSize: 15 }}>→ العودة للقائمة</button>
        <span className="brandmark">سلتك</span>
        <span style={{ width: 60 }} />
      </div>

      <h2 style={{ fontSize: 22, margin: "18px 2px 12px", display: "flex", alignItems: "center", gap: 10 }}>
        <Star size={20} color="var(--nhas)" />
        {tableCtx ? `طلب على الطاولة ${tableCtx.replace("t", "")}` : "طلب إمبورتر"}
      </h2>

      {items.map((it) => {
        const d = dishes.find((x) => x.id === it.dishId);
        return (
          <div className="card cart-item" key={it.dishId}>
            <div className="cart-item-art">
              <DishArt art={d.art} />
            </div>
            <div className="cart-item-main">
              <h3>{d.name}</h3>
              {it.note && <div className="cart-item-note">ملاحظة: {it.note}</div>}
              <div className="cart-item-foot">
                <div className="stepper" style={{ gap: 6 }}>
                  <button className="stepper-minus" onClick={() => store.setCartQty(it.dishId, it.qty - 1, it.note)}>−</button>
                  <span className="qty" style={{ minWidth: 20 }}>{it.qty}</span>
                  <button onClick={() => store.setCartQty(it.dishId, it.qty + 1, it.note)}>+</button>
                </div>
                <span className="cart-item-price">{fmtDZD(d.price * it.qty)}</span>
              </div>
              <button className="cart-remove" onClick={() => store.setCartQty(it.dishId, 0)}>إزالة</button>
            </div>
          </div>
        );
      })}

      {!tableCtx && (
        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor="take-name">الاسم للفاتورة (اختياري)</label>
          <input className="input" id="take-name" placeholder="اكتب اسمك…" value={takeawayName} onChange={(e) => setTakeawayName(e.target.value)} />
        </div>
      )}

      {items.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--fham-3)", fontWeight: 700 }}>
          سلتك فارغة
        </div>
      )}

      {items.length > 0 && (
        <div style={{ position: "sticky", bottom: 0, paddingTop: 12, background: "var(--jibs)", borderTop: "1px solid var(--raml)" }}>
          <div className="cart-totals">
            <div className="tr"><span>عدد الأطباق</span><span>{items.reduce((a, i) => a + i.qty, 0)}</span></div>
            <div className="tr"><span>الإجمالي</span><span>{fmtDZD(total)}</span></div>
            <div className="tr grand"><span>المطلوب دفعه</span><span>{fmtDZD(total)}</span></div>
          </div>
          <button className="btn btn-primary btn-lg btn-block" style={{ margin: "12px 0 calc(14px + env(safe-area-inset-bottom))" }} onClick={onSend}>
            <Star size={18} color="#fff" />
            إرسال الطلب للمطبخ
          </button>
        </div>
      )}
    </div>
  );
}

function OrdersView({ open, onClose }) {
  const store = useStore();
  const { state, myOrders } = store;
  const orders = myOrders
    .map((id) => state.orders.find((o) => o.id === id))
    .filter(Boolean)
    .reverse();

  return (
    <Sheet open={open} onClose={onClose} title="طلباتي">
      <p style={{ color: "var(--fham-3)", fontSize: 13, marginBottom: 8 }}>
        طلبات هذه الجلسة — تتبع الحالة مباشرة من المطبخ.
      </p>
      <div className="my-orders" style={{ padding: 0 }}>
        {orders.length === 0 && (
          <p style={{ color: "var(--fham-3)", fontWeight: 700, padding: "30px 0", textAlign: "center" }}>
            لا توجد طلبات بعد
          </p>
        )}
        {orders.map((o) => {
          const lines = o.items
            .map((it) => `${store.state.dishes.find((d) => d.id === it.dishId)?.name || ""} ×${it.qty}`)
            .join("، ");
          return (
            <div className="card oh-order" key={o.id}>
              <div className="oh-head">
                <span className="oh-no">طلب رقم {o.no}</span>
                <StatusChip status={o.status} />
              </div>
              <div className="oh-items">{lines}</div>
              <div style={{ marginTop: 6, fontSize: 13, color: "var(--fham-3)" }}>
                {new Date(o.createdAt).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })} — {fmtDZD(orderTotal(o, store.state.dishes))}
              </div>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

export function PortalCart() {
  const store = useStore();
  const items = Object.values(store.cart);
  if (!items.length) return null;
  const total = items.reduce((a, i) => a + (store.state.dishes.find((d) => d.id === i.dishId)?.price || 0) * i.qty, 0);
  const count = items.reduce((a, i) => a + i.qty, 0);
  return createPortal(
    <div className="cart-bar">
      <div className="cart-bar-inner">
        <span className="cart-icon">
          <Star size={20} color="#fff" />
          <span className="cart-count">{count}</span>
        </span>
        <div className="cart-txt">
          <div className="c-words">في سلتك</div>
          <div className="c-total">{fmtDZD(total)}</div>
        </div>
        <button className="cart-cta">مراجعة السلة</button>
      </div>
    </div>,
    document.body
  );
}