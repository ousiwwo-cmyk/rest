import { useMemo, useState } from "react";
import { useStore } from "../../store/StoreContext";
import { fmtDZD } from "../../store/utils";
import Star from "../../components/Star";
import DishArt from "../../components/DishArt";
import { Modal } from "../../components/ui";
import "./manager.css";

const ART_KEYS = ["soup", "couscous", "tajine", "grill", "trad", "drink", "dessert"];

export function MenuSection() {
  const store = useStore();
  const { state, upsertDish, deleteDish } = store;
  const [editing, setEditing] = useState(null);

  const empty = () => ({
    id: `d${Date.now().toString(36)}`,
    cat: "trad",
    name: "",
    desc: "",
    price: 800,
    art: "trad",
    avail: true,
  });

  const cats = state.categories;

  return (
    <>
      <h1>
        <Star size={26} color="var(--nhas)" />
        إدارة القائمة
      </h1>
      <div className="sub">أطباق، أسعار، وتوفر لحظي يظهر في واجهة الزبون والمطبخ.</div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => setEditing(empty())}>
          <Star size={15} color="#fff" /> إضافة طبق
        </button>
      </div>

      {cats.map((c) => {
        const items = state.dishes.filter((d) => d.cat === c.id);
        if (!items.length) return null;
        return (
          <div className="panel cat-block" key={c.id}>
            <h2>{c.name} <span style={{ color: "var(--fham-3)", fontSize: 13 }}>({items.length})</span></h2>
            {items.map((d) => (
              <div className="mng-dish-row" key={d.id}>
                <div style={{ width: 52, height: 52, overflow: "hidden", borderRadius: 10 }}>
                  <DishArt art={d.art} />
                </div>
                <div>
                  <b>{d.name}</b>
                  <div style={{ fontSize: 12, color: "var(--fham-3)" }}>{d.desc}</div>
                </div>
                <b style={{ color: "var(--bhar)" }}>{fmtDZD(d.price)}</b>
                <button className={`switch ${d.avail ? "on" : ""}`} onClick={() => upsertDish({ ...d, avail: !d.avail })} aria-label="توفر" />
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="btn btn-soft" style={{ minHeight: 36, fontSize: 13, padding: "0 12px" }} onClick={() => setEditing(d)}>تعديل</button>
                  <button className="btn btn-ghost" style={{ minHeight: 36, fontSize: 13, padding: "0 12px", color: "var(--felfel)" }} onClick={() => deleteDish(d.id)}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        );
      })}

      {editing && (
        <DishModal
          dish={editing}
          cats={cats}
          onSave={(d) => { upsertDish(d); setEditing(null); }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function DishModal({ dish, cats, onSave, onClose }) {
  const [f, setF] = useState(dish);
  return (
    <Modal open onClose={onClose} title={dish.name ? "تعديل الطبق" : "طبق جديد"}>
      <div className="mng-form-grid">
        <div className="field">
          <label>اسم الطبق</label>
          <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </div>
        <div className="field">
          <label>السعر (دج)</label>
          <input className="input" type="number" min={0} value={f.price} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} />
        </div>
        <div className="field">
          <label>التصنيف</label>
          <select className="select" value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>الرسم التوضيحي</label>
          <select className="select" value={f.art} onChange={(e) => setF({ ...f, art: e.target.value })}>
            {ART_KEYS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="field" style={{ gridColumn: "1 / -1" }}>
          <label>الوصف</label>
          <textarea className="textarea" style={{ minHeight: 70 }} value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 18, alignItems: "center" }}>
        <button className={`switch ${f.avail ? "on" : ""}`} onClick={() => setF({ ...f, avail: !f.avail })} aria-label="توفر" />
        <span style={{ fontWeight: 700, fontSize: 14 }}>{f.avail ? "متوفر" : "غير متوفر"}</span>
        <div style={{ flex: 1 }} />
        <button className="btn btn-ghost" onClick={onClose}>إلغاء</button>
        <button className="btn btn-primary" disabled={!f.name.trim()} onClick={() => onSave(f)}>حفظ</button>
      </div>
    </Modal>
  );
}

export function StaffSection() {
  const store = useStore();
  const { state, upsertStaff, toggleStaffActive } = store;
  const [adding, setAdding] = useState(false);
  const [nf, setNf] = useState({ name: "", role: "waiter", username: "", password: "1234", active: true });

  const roleName = { waiter: "نادل", cashier: "كاشير", manager: "مدير" };
  const roleCls = { waiter: "role-waiter", cashier: "role-cashier", manager: "role-manager" };

  const save = () => {
    if (!nf.name.trim() || !nf.username.trim()) return;
    upsertStaff({ id: `u${Date.now().toString(36)}`, ...nf });
    setAdding(false);
    setNf({ name: "", role: "waiter", username: "", password: "1234", active: true });
  };

  return (
    <>
      <h1>
        <Star size={26} color="var(--nhas)" />
        إدارة الموظفين
      </h1>
      <div className="sub">حسابات النوادل والكاشير مع صلاحيات الدخول.</div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          <Star size={15} color="#fff" /> إضافة موظف
        </button>
      </div>

      <table className="tbl" style={{ width: "100%" }}>
        <thead>
          <tr>
            <th>الاسم</th>
            <th>الدور</th>
            <th>اسم المستخدم</th>
            <th>نشط</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {state.staff.map((s) => (
            <tr key={s.id}>
              <td style={{ fontWeight: 700 }}>{s.name}</td>
              <td><span className={`role-chip ${roleCls[s.role]}`}>{roleName[s.role]}</span></td>
              <td style={{ direction: "ltr" }}>{s.username}</td>
              <td>
                <button className={`switch ${s.active ? "on" : ""}`} onClick={() => toggleStaffActive(s.id)} aria-label="نشط" />
              </td>
              <td>
                {s.id !== store.user.id && (
                  <button className="btn btn-ghost" style={{ minHeight: 34, fontSize: 13, color: "var(--felfel)" }} onClick={() => store.deleteStaff(s.id)}>حذف</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {adding && (
        <Modal open onClose={() => setAdding(false)} title="موظف جديد">
          <div className="mng-form-grid">
            <div className="field">
              <label>الاسم الكامل</label>
              <input className="input" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} />
            </div>
            <div className="field">
              <label>الصلاحية</label>
              <select className="select" value={nf.role} onChange={(e) => setNf({ ...nf, role: e.target.value })}>
                <option value="waiter">نادل</option>
                <option value="cashier">كاشير</option>
                <option value="manager">مدير</option>
              </select>
            </div>
            <div className="field">
              <label>اسم المستخدم</label>
              <input className="input" value={nf.username} onChange={(e) => setNf({ ...nf, username: e.target.value })} />
            </div>
            <div className="field">
              <label>كلمة المرور</label>
              <input className="input" value={nf.password} onChange={(e) => setNf({ ...nf, password: e.target.value })} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setAdding(false)}>إلغاء</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={save}>حفظ</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function ReportsSection() {
  const store = useStore();
  const { state } = store;
  const [range, setRange] = useState("today");

  const bounds = () => {
    const now = new Date();
    if (range === "today") {
      const s = new Date(); s.setHours(0, 0, 0, 0);
      return [s.getTime(), now.getTime()];
    }
    if (range === "week") {
      const s = new Date(); s.setDate(s.getDate() - 6); s.setHours(0, 0, 0, 0);
      return [s.getTime(), now.getTime()];
    }
    const s = new Date(now.getFullYear(), now.getMonth(), 1);
    return [s.getTime(), now.getTime()];
  };

  const [from, to] = bounds();
  const tx = state.transactions.filter((t) => t.at >= from && t.at <= to);
  const orders = state.orders.filter((o) => o.createdAt >= from && o.createdAt <= to);
  const revenue = tx.reduce((a, t) => a + t.amount, 0);
  const avg = revenue / (tx.length || 1);

  const dayBars = useMemo(() => {
    const n = range === "today" ? 1 : range === "week" ? 7 : 30;
    const days = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (range === "month" ? i : range === "week" ? i : 0));
      const nextD = new Date(d); nextD.setDate(d.getDate() + 1);
      const sum = state.transactions.filter((t) => t.at >= d.getTime() && t.at < nextD.getTime()).reduce((a, t) => a + t.amount, 0);
      days.push({ d, sum });
    }
    return days;
  }, [state.transactions, range]);
  const maxBar = Math.max(...dayBars.map((x) => x.sum), 1);

  const topDishes = useMemo(() => {
    const map = {};
    orders.forEach((o) => o.items.forEach((it) => {
      map[it.dishId] = (map[it.dishId] || 0) + it.qty;
    }));
    return Object.entries(map)
      .map(([id, qty]) => ({ d: state.dishes.find((x) => x.id === id), qty }))
      .filter((x) => x.d)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [orders, state.dishes]);
  const maxDish = Math.max(...topDishes.map((x) => x.qty), 1);

  return (
    <>
      <h1>
        <Star size={26} color="var(--nhas)" />
        تقارير المبيعات
      </h1>
      <div className="sub">ملخص مبسّط لحركة المطعم.</div>

      <div className="pos-cats" style={{ marginTop: 6 }}>
        {[["today", "اليوم"], ["week", "آخر 7 أيام"], ["month", "الشهر"]].map(([k, n]) => (
          <button key={k} className={`chip ${range === k ? "on" : ""}`} onClick={() => setRange(k)}>{n}</button>
        ))}
      </div>

      <div className="metric-grid">
        <div className="metric">
          <div className="m-label"><Star size={13} color="var(--naanaa)" /> الإيرادات</div>
          <div className="m-value">{fmtDZD(revenue)}</div>
          <div className="m-sub">{tx.length} فاتورة مدفوعة</div>
        </div>
        <div className="metric">
          <div className="m-label"><Star size={13} color="var(--bhar)" /> الطلبات</div>
          <div className="m-value">{orders.length}</div>
          <div className="m-sub">{orders.filter((o) => o.type === "takeaway").length} إمبورتر</div>
        </div>
        <div className="metric copper">
          <div className="m-label"><Star size={13} color="var(--nhas)" /> متوسط الفاتورة</div>
          <div className="m-value">{fmtDZD(Math.round(avg))}</div>
          <div className="m-sub">لكل عملية دفع</div>
        </div>
      </div>

      <div className="panel">
        <h2>
          <Star size={15} color="var(--nhas)" />
          {range === "today" ? "مبيعات اليوم" : range === "week" ? "مبيعات آخر 7 أيام" : "مبيعات الشهر"} (يرسم كل يوم)
        </h2>
        <div className="bars" style={{ height: range === "month" ? 120 : 150 }}>
          {dayBars.map(({ d, sum }) => (
            <div className="bar-col" key={d.getTime()}>
              <div className={`b ${sum === maxBar && sum > 0 ? "hi" : ""}`} style={{ height: `${Math.max((sum / maxBar) * 100, 4)}%` }} title={fmtDZD(sum)} />
              <div className="lbl">{new Intl.DateTimeFormat("ar-DZ", { day: "2-digit" }).format(d)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>
          <Star size={15} color="var(--nhas)" />
          الأطباق الأكثر طلباً
        </h2>
        {topDishes.length === 0 && <p style={{ color: "var(--fham-3)" }}>لا بيانات بعد.</p>}
        {topDishes.map(({ d, qty }) => (
          <div className="report-rows" key={d.id}>
            <span style={{ fontWeight: 700 }}>{d.name}</span>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flex: 1 }}>
              <b style={{ fontSize: 13 }}>{d.price} دج/طبق</b>
              <div style={{ flex: 1, background: "var(--jibs-deep)", borderRadius: 99, height: 8, overflow: "hidden" }}>
                <div style={{ width: `${(qty / maxDish) * 100}%`, height: "100%", background: "var(--nhas)" }} />
              </div>
              <b>{qty}</b>
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <h2>
          <Star size={15} color="var(--nhas)" />
          آخر المعاملات
        </h2>
        <table className="tbl" style={{ width: "100%" }}>
          <thead>
            <tr>
              <th>الوقت</th>
              <th>النوع</th>
              <th>المسؤول</th>
              <th>المبلغ</th>
            </tr>
          </thead>
          <tbody>
            {[...tx].sort((a, b) => b.at - a.at).map((t) => (
              <tr key={t.id}>
                <td>{new Date(t.at).toLocaleString("ar-DZ", { dateStyle: "short", timeStyle: "short" })}</td>
                <td>{t.kind === "dinein" ? `طاولة ${t.tableId?.replace("t", "") || ""}` : "إمبورتر"}</td>
                <td>{state.staff.find((s) => s.id === t.by)?.name || "—"}</td>
                <td style={{ fontWeight: 800 }}>{fmtDZD(t.amount)}</td>
              </tr>
            ))}
            {tx.length === 0 && (
              <tr><td colSpan="4" style={{ textAlign: "center", color: "var(--fham-3)" }}>لا معاملات في هذه الفترة</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}