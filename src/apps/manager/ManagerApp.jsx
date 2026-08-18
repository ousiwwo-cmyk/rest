import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useStore } from "../../store/StoreContext";
import { fmtDZD } from "../../store/utils";
import Star from "../../components/Star";
import Login from "../../components/Login";
import { Modal } from "../../components/ui";
import { MenuSection, StaffSection, ReportsSection } from "./ManagerSections";
import "./manager.css";

export default function ManagerApp() {
  const store = useStore();
  const { user } = store;
  if (!user || user.role !== "manager") return <Login title="لوحة تحكم المدير" />;
  return <ManagerShell />;
}

const NAV = [
  { id: "dash", name: "نظرة عامة", icon: "◈" },
  { id: "tables", name: "الطاولات و QR", icon: "◈" },
  { id: "menu", name: "إدارة القائمة", icon: "◈" },
  { id: "staff", name: "الموظفون", icon: "◈" },
  { id: "reports", name: "التقارير", icon: "◈" },
];

function ManagerShell() {
  const store = useStore();
  const [page, setPage] = useState("dash");

  return (
    <div className="mng">
      <div className="mng-shell">
        <aside className="mng-side">
          <div className="brand">
            <Star size={22} />
            القصبة
          </div>
          <nav className="mng-nav" aria-label="التنقل الرئيسي">
            {NAV.map((n) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                onClick={(e) => { e.preventDefault(); setPage(n.id); }}
                className={page === n.id ? "on" : ""}
              >
                <Star size={14} color="currentColor" filled={page === n.id} />
                {n.name}
              </a>
            ))}
            <a href="#logout" onClick={(e) => { e.preventDefault(); store.logout(); }}>
              <Star size={14} color="currentColor" filled={false} />
              خروج
            </a>
          </nav>
          <div className="foot">تحكم المدير · {store.user.name}<br />جلسة آمنة</div>
        </aside>

        <main className="mng-main" key={page}>
          {page === "dash" && <Dashboard />}
          {page === "tables" && <TablesSection />}
          {page === "menu" && <MenuSection />}
          {page === "staff" && <StaffSection />}
          {page === "reports" && <ReportsSection />}
        </main>
      </div>
    </div>
  );
}

function Dashboard() {
  const store = useStore();
  const { state, tableState, openSessions } = store;
  const today0 = new Date();
  today0.setHours(0, 0, 0, 0);

  const todayTx = state.transactions.filter((t) => t.at >= today0.getTime());
  const salesToday = todayTx.reduce((a, t) => a + t.amount, 0);
  const todayOrders = state.orders.filter((o) => o.createdAt >= today0.getTime());
  const kitchenWait = state.orders.filter((o) => o.status === "sent" || o.status === "preparing").length;
  const ready = state.orders.filter((o) => o.status === "ready").length;

  const days = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const start = d.getTime();
      const end = start + 86400000;
      const sum = state.transactions.filter((t) => t.at >= start && t.at < end).reduce((a, t) => a + t.amount, 0);
      out.push({ d, sum });
    }
    return out;
  }, [state.transactions]);
  const maxDay = Math.max(...days.map((x) => x.sum), 1);

  const catStats = useMemo(() => {
    const map = {};
    todayOrders.forEach((o) =>
      o.items.forEach((it) => {
        const d = state.dishes.find((x) => x.id === it.dishId);
        const c = state.categories.find((x) => x.id === d?.cat)?.name || "أخرى";
        map[c] = (map[c] || 0) + it.qty;
      })
    );
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [todayOrders, state.dishes, state.categories]);
  const maxCat = Math.max(...catStats.map(([, n]) => n), 1);

  return (
    <>
      <h1>
        <Star size={26} color="var(--nhas)" />
        نظرة عامة
      </h1>
      <div className="sub">آخر تحديث {new Date().toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}</div>

      <div className="metric-grid">
        <div className="metric">
          <div className="m-label"><Star size={13} color="var(--naanaa)" /> مبيعات اليوم</div>
          <div className="m-value">{fmtDZD(salesToday)}</div>
          <div className="m-sub">{todayTx.length} فاتورة</div>
        </div>
        <div className="metric">
          <div className="m-label"><Star size={13} color="var(--bhar)" /> طلبات اليوم</div>
          <div className="m-value">{todayOrders.length}</div>
          <div className="m-sub">{todayOrders.filter((o) => o.type === "takeaway").length} إمبورتر</div>
        </div>
        <div className="metric">
          <div className="m-label"><Star size={13} color="var(--zaafran)" /> طاولات نشطة</div>
          <div className="m-value">{openSessions.length}</div>
          <div className="m-sub">من إجمالي {state.tables.length}</div>
        </div>
        <div className="metric copper">
          <div className="m-label"><Star size={13} color="var(--nhas)" /> في المطبخ</div>
          <div className="m-value">{kitchenWait}</div>
          <div className="m-sub">{ready} جاهزة للتسليم</div>
        </div>
      </div>

      <div className="panel">
        <h2>
          <Star size={15} color="var(--nhas)" />
          حالة الطاولات مباشرة
        </h2>
        <div className="live-strip">
          {state.tables.map((t) => {
            const st = tableState(t.id).status;
            return (
              <div className={`live-tbl ${st}`} key={t.id}>
                <div className="n">{t.name.replace("طاولة ", "")}</div>
                <div className="s">
                  {st === "free" ? "متاحة" : st === "busy" ? "جلسة نشطة" : "طلب جديد"}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel">
        <h2>
          <Star size={15} color="var(--nhas)" />
          مبيعات آخر 7 أيام
        </h2>
        <div className="bars">
          {days.map(({ d, sum }) => {
            const h = (sum / maxDay) * 100;
            return (
              <div className="bar-col" key={d.getTime()}>
                <div className="lbl">{sum > 0 ? Math.round(sum / 100) + "00+" : ""}</div>
                <div className={`b ${sum === maxDay && sum > 0 ? "hi" : ""}`} style={{ height: `${Math.max(h, 5)}%` }} title={fmtDZD(sum)} />
                <div className="lbl">{new Intl.DateTimeFormat("ar-DZ", { day: "2-digit" }).format(d)}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel">
        <h2>
          <Star size={15} color="var(--nhas)" />
          الأصناف الأكثر طلباً اليوم
        </h2>
        {catStats.length === 0 && <p style={{ color: "var(--fham-3)" }}>لا مبيعات مسجلة اليوم بعد.</p>}
        {catStats.map(([c, n]) => (
          <div className="report-rows" key={c}>
            <span style={{ fontWeight: 700 }}>{c}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, maxWidth: 260 }}>
              <div style={{ flex: 1, background: "var(--jibs-deep)", borderRadius: 99, height: 10, overflow: "hidden" }}>
                <div style={{ width: `${(n / maxCat) * 100}%`, height: "100%", background: "var(--bhar)" }} />
              </div>
              <b>{n}</b>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function TablesSection() {
  const store = useStore();
  const { state, tableState, openSessions } = store;
  const [qr, setQr] = useState(null);
  const [adding, setAdding] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [nf, setNf] = useState({ name: `طاولة ${state.tables.length + 1}`, seats: 4, area: "الصالة" });

  const saveNew = () => {
    const id = `t${Date.now().toString(36)}`;
    store.upsertTable({ id, name: nf.name, seats: nf.seats, area: nf.area });
    setAdding(false);
    setNf({ name: `طاولة ${state.tables.length + 2}`, seats: 4, area: "الصالة" });
  };

  return (
    <>
      <h1>
        <Star size={26} color="var(--nhas)" />
        الطاولات و أكواد QR
      </h1>
      <div className="sub">طباعة بطاقة QR لكل طاولة ليطلب الزبون مباشرة من هاتفه.</div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          <Star size={15} color="#fff" /> إضافة طاولة
        </button>
      </div>

      <div className="mng-tbl-grid">
        {state.tables.map((t) => {
          const st = tableState(t.id).status;
          const ses = openSessions.find((s) => s.tableId === t.id);
          return (
            <div className="mng-tbl" key={t.id}>
              <div className={`head ${st}`}>
                <span className="tno">{t.name}</span>
                <Star size={14} color="#fff" filled={st !== "free"} />
              </div>
              <div className="body">
                <div className="row"><span>المقاعد</span><span>{t.seats}</span></div>
                <div className="row"><span>المنطقة</span><span>{t.area}</span></div>
                <div className="row">
                  <span>الحالة</span>
                  <span>{st === "free" ? "متاحة" : st === "busy" ? `جلسة منذ ${rel(ses?.openedAt)}` : "طلب بمراجعة"}</span>
                </div>
              </div>
              <div className="acts">
                <button className="btn btn-soft" style={{ flex: 1, minHeight: 40, fontSize: 14 }} onClick={() => setQr(t)}>
                  QR الطباعة
                </button>
                <button className="btn btn-ghost" style={{ minHeight: 40, fontSize: 14 }} onClick={() => setConfirmDel(t)}>
                  حذف
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {adding && (
        <Modal open onClose={() => setAdding(false)} title="إضافة طاولة جديدة">
          <div className="mng-form-grid">
            <div className="field">
              <label>اسم الطاولة</label>
              <input className="input" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} />
            </div>
            <div className="field">
              <label>عدد المقاعد</label>
              <input className="input" type="number" min={1} max={20} value={nf.seats} onChange={(e) => setNf({ ...nf, seats: Number(e.target.value) })} />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>المنطقة</label>
              <select className="select" value={nf.area} onChange={(e) => setNf({ ...nf, area: e.target.value })}>
                <option>الصالة</option>
                <option>الطابق الأول</option>
                <option>الشرفة</option>
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setAdding(false)}>إلغاء</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={saveNew}>حفظ</button>
          </div>
        </Modal>
      )}

      {confirmDel && (
        <Modal open onClose={() => setConfirmDel(null)} title={`حذف ${confirmDel.name}`}>
          <p style={{ color: "var(--fham-2)" }}>سيُحذف هذا الفرع نهائياً ولا يمكن التراجع. الطاولات المرتبطة بجلسات نشطة لا تُحذف.</p>
          <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmDel(null)}>إلغاء</button>
            <button
              className="btn btn-danger"
              style={{ flex: 1 }}
              onClick={() => {
                if (!openSessions.find((s) => s.tableId === confirmDel.id)) store.deleteTable(confirmDel.id);
                setConfirmDel(null);
              }}
            >
              حذف فعلاً
            </button>
          </div>
        </Modal>
      )}

      {qr && (
        <Modal open onClose={() => setQr(null)} title="بطاقة الطاولة">
          <div className="print-area" style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22, marginBottom: 4, display: "flex", justifyContent: "center", gap: 8 }}>
              <Star size={18} color="var(--nhas)" /> {qr.name}
            </div>
            <div style={{ color: "var(--fham-3)", fontSize: 13, marginBottom: 14 }}>امسح الرمز لطلب مباشرة من القائمة</div>
            <div className="qr-frame">
              <QRCodeSVG value={`${typeof window !== "undefined" ? window.location.origin : ""}/#/m/${qr.id}`} size={220} fgColor="#1c2e36" />
            </div>
            <div className="qr-url">/#/m/{qr.id}</div>
            <div style={{ marginTop: 12, color: "var(--fham-2)", fontSize: 14 }}>
              {qr.seats} مقاعد · {qr.area} · رقم الطاولة <b>{qr.name.replace("طاولة ", "")}</b>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => window.print()}>
              <Star size={15} color="#fff" /> طباعة البطاقة
            </button>
            <button className="btn btn-ghost" onClick={() => setQr(null)}>إغلاق</button>
          </div>
        </Modal>
      )}
    </>
  );
}

function rel(ts) {
  if (!ts) return "";
  const m = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  return m < 60 ? `${m} د` : `${Math.floor(m / 60)} س`;
}