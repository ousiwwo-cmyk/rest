// محاكاة «سوبربيز» محلي: جاهز لاختبار التزامن بين الأجهزة دون اتصال.
// يشغّل متجرين (نادل + مطبخ) يشاركان نفس المخزن، يتزامنان عبر realtime وهمي.
import { createSyncEngine } from "../src/store/sync.js";

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

class FakeSupabase {
  constructor() {
    this.tables = {
      categories: [],
      dishes: [{ id: "d1", name: "كسكس", price: 350, category_id: "c1" }],
      tables_room: [{ id: "t1", name: "طاولة 1", seats: 4, area: "الداخل" }],
      staff: [{ id: "u1", user: "amir", password: "1234", name: "أمير", role: "waiter" }],
      sessions: [],
      orders: [],
      order_items: [],
      transactions: [],
    };
    this.subscribers = new Set();
  }

  emit(table, row, type) {
    this.subscribers.forEach((fn) => fn({ table, eventType: type, new: row }));
  }

  async list(table) {
    return JSON.parse(JSON.stringify(this.tables[table] || []));
  }

  async insert(table, row) {
    this.tables[table].push({ ...row });
    this.emit(table, row, "INSERT");
    return { ...row };
  }

  async update(table, id, patch) {
    const r = this.tables[table].find((x) => x.id === id);
    if (!r) throw new Error("not found: " + table + "/" + id);
    Object.assign(r, patch);
    this.emit(table, { ...r }, "UPDATE");
    return { ...r };
  }

  async remove(table, id) {
    this.tables[table] = this.tables[table].filter((x) => x.id !== id);
    this.emit(table, { id }, "DELETE");
  }

  async rpc(name, payload = {}) {
    if (name === "close_session") {
      const { p_session_id, p_by } = payload;
      const openOrders = this.tables.orders.filter((o) => o.session_id === p_session_id && o.status !== "delivered");
      openOrders.forEach((o) => {
        o.status = "delivered";
        this.emit("orders", { ...o }, "UPDATE");
        const total = o.items ? o.items.reduce((s, it) => s + (this.tables.dishes.find((d) => d.id === it.dish_id)?.price || 0) * it.qty, 0) : 0;
        const t = { id: "tx" + Math.random().toString(36).slice(2), kind: "dinein", amount: total, by_user: p_by, at: Date.now(), order_id: o.id, session_id: p_session_id, table_id: o.table_id };
        this.tables.transactions.push(t);
        this.emit("transactions", t, "INSERT");
      });
      const s = this.tables.sessions.find((x) => x.id === p_session_id);
      if (s) { s.closed_at = Date.now(); this.emit("sessions", { ...s }, "UPDATE"); }
    }
    if (name === "reset_all") {
      ["order_items", "orders", "sessions", "transactions", "tables_room", "staff", "dishes", "categories"].forEach((t) => (this.tables[t] = []));
    }
  }

  subscribe(onEvent) {
    this.subscribers.add(onEvent);
    return () => this.subscribers.delete(onEvent);
  }
}

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("  OK  " + name); }
  else { fail++; console.log("  FAIL " + name); }
}
function done() {
  console.log(fail === 0 ? `\nSYNC TEST OK (${pass} checks)` : `\nSYNC TEST FAILED (${fail}/${pass + fail})`);
  process.exit(fail === 0 ? 0 : 1);
}

const backend = new FakeSupabase();
const waiter = createSyncEngine({ db: backend });
const kds = createSyncEngine({ db: backend });

await waiter.mount();
await kds.mount();
check("انضمام الجهازين متزامن", waiter.ready && kds.ready);

// 1) النادل يثبّت طلباً → يصل للمطبخ تلقائياً عبر realtime
const now = Date.now();
await waiter.openSession({ id: "s1", tableId: "t1", waiterId: "u1", openedAt: now, closedAt: null });
await waiter.placeOrder(
  { id: "o1", no: 1001, type: "dinein", channel: "waiter", status: "sent", createdAt: now, tableId: "t1", sessionId: "s1", takeaway: null, customerId: null, items: [] },
  [{ dishId: "d1", qty: 2, note: "بدون حار" }]
);
await delay(200);
{
  const o = kds.snapshot.orders.find((x) => x.id === "o1");
  check("طلب النادل ظهر عند المطبخ", !!o);
  check("حالة الطلب sent عند المطبخ", o?.status === "sent");
  check("رقم الطلب 1001 عند المطبخ", o?.no === 1001);
  check("مكوّنات الطلب وصلت", o?.items?.length === 1 && o.items[0].qty === 2 && o.items[0].note === "بدون حار");
}

// 2) المطبخ يغيّر الحالة → النادل يستلم التحديث
await kds.setOrderStatus("o1", "preparing");
await delay(200);
check("تحديث المطبخ ظهر عند النادل", waiter.snapshot.orders.find((x) => x.id === "o1")?.status === "preparing");

// 3) الأرقام التلقائية مشتركة بين الأجهزة (لا تتعارض)
await waiter.placeOrder(
  { id: "o2", no: await waiter.noNext(), type: "takeaway", channel: "waiter", status: "sent", createdAt: now, tableId: null, sessionId: null, takeaway: "زبون", customerId: null, items: [] },
  [{ dishId: "d1", qty: 1, note: "" }]
);
await delay(200);
check("رقم تلقائي موحّد (1002 عند المطبخ)", kds.snapshot.orders.find((x) => x.id === "o2")?.no === 1002);

// 4) فتح جلوسة من جهة → حساب من جهة أخرى
await kds.openSession({ id: "s2", tableId: "t1", waiterId: "u1", openedAt: now, closedAt: null });
await delay(200);
check("الجلوسة ظهرت عند النادل", !!waiter.snapshot.sessions.find((x) => x.id === "s2"));

await waiter.closeSession("s1", "u2");
await delay(200);
check("الجلوسة أُغلقت عند الجميع", waiter.snapshot.sessions.find((x) => x.id === "s1")?.closedAt && kds.snapshot.sessions.find((x) => x.id === "s1")?.closedAt);
check("الطلب أصبح delivered بعد الحساب", kds.snapshot.orders.find((x) => x.id === "o1")?.status === "delivered");
check("المعاملات سُجّلت", kds.snapshot.transactions.some((t) => t.orderId === "o1"));

// 5) حذف/تعديل ينتشر
await kds.upsertRow("staff", { id: "u9", user: "nouveau", password: "0000", name: "جديد", role: "waiter" });
await delay(200);
check("موظف جديد ظهر عند النادل", !!waiter.snapshot.staff.find((x) => x.id === "u9"));
await waiter.deleteRow("staff", "u9");
await delay(200);
check("الموظف حُذف عند المطبخ", !kds.snapshot.staff.find((x) => x.id === "u9"));

waiter.dispose();
kds.dispose();
done();