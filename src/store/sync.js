import { db as realDb } from "../lib/supabase.js";
import { uid } from "./utils.js";

function rowToSession(r) {
  return { id: r.id, tableId: r.table_id, waiterId: r.waiter_id, openedAt: r.opened_at, closedAt: r.closed_at };
}
function rowToTrans(r) {
  return { id: r.id, kind: r.kind, amount: r.amount, by: r.by_user, at: r.at, orderId: r.order_id, sessionId: r.session_id, tableId: r.table_id };
}

async function fetchSnapshot(database) {
  const [categories, dishes, tables, staff, sessions, orders, items, transactions] = await Promise.all([
    database.list("categories"),
    database.list("dishes"),
    database.list("tables_room"),
    database.list("staff"),
    database.list("sessions"),
    database.list("orders"),
    database.list("order_items"),
    database.list("transactions"),
  ]);
  const byOrder = {};
  (items || []).forEach((it) => {
    (byOrder[it.order_id] ||= []).push(it);
  });
  return {
    categories: categories || [],
    dishes: dishes || [],
    tables: tables || [],
    staff: staff || [],
    sessions: (sessions || []).map(rowToSession),
    orders: (orders || []).map((o) => ({
      id: o.id,
      no: o.no,
      type: o.type,
      channel: o.channel,
      status: o.status,
      createdAt: o.created_at,
      tableId: o.table_id,
      sessionId: o.session_id,
      takeaway: o.takeaway,
      customerId: o.customer_id,
      items: (byOrder[o.id] || []).map((i) => ({ dishId: i.dish_id, qty: i.qty, note: i.note })),
    })),
    transactions: (transactions || []).map(rowToTrans),
  };
}

export function createSyncEngine(options = {}) {
  const db = options.db || realDb;
  if (!db) return null;

  const listeners = new Set();
  let snapshot = { categories: [], dishes: [], tables: [], staff: [], sessions: [], orders: [], transactions: [] };
  let ready = false;
  let timer = null;
  let unsub = null;
  let poll = null;

  const emit = () => listeners.forEach((l) => l(snapshot, ready));

  const schedule = (ms = 120) => {
    clearTimeout(timer);
    timer = setTimeout(refresh, ms);
  };

  async function refresh() {
    try {
      snapshot = await fetchSnapshot(db);
      ready = true;
      emit();
    } catch (e) {
      console.error("[sync] فشل سحب البيانات:", e);
    }
  }

  async function mount() {
    unsub = db.subscribe(() => schedule());
    await refresh();
    poll = setInterval(() => schedule(0), 15000);
  }

  function dispose() {
    clearInterval(poll);
    clearTimeout(timer);
    if (unsub) unsub();
    listeners.clear();
  }

  const engine = {
    get snapshot() { return snapshot; },
    get ready() { return ready; },
    on(l) { listeners.add(l); l(snapshot, ready); return () => listeners.delete(l); },
    mount,
    dispose,
    refresh,
    schedule,

    async noNext() {
      const orders = snapshot.orders;
      return (orders.reduce((m, o) => Math.max(m, o.no || 0), 1000) + 1);
    },

    async placeOrder(order, items) {
      await db.insert("orders", {
        id: order.id, no: order.no, type: order.type, channel: order.channel,
        status: order.status, created_at: order.createdAt,
        table_id: order.tableId || null, session_id: order.sessionId || null,
        takeaway: order.takeaway || null, customer_id: null,
      });
      for (let i = 0; i < items.length; i++) {
        await db.insert("order_items", { order_id: order.id, dish_id: items[i].dishId, qty: items[i].qty, note: items[i].note, position: i });
      }
      schedule();
    },

    async setOrderStatus(id, status) {
      await db.update("orders", id, { status });
      schedule();
    },

    async openSession(session) {
      await db.insert("sessions", { id: session.id, table_id: session.tableId, waiter_id: session.waiterId, opened_at: session.openedAt, closed_at: null });
      schedule();
    },

    async closeSession(sessionId, byUserId) {
      await db.rpc("close_session", { p_session_id: sessionId, p_by: byUserId });
      schedule();
    },

    async settleTakeaway(orderId, byUserId) {
      await db.update("orders", orderId, { status: "delivered" });
      const o = snapshot.orders.find((x) => x.id === orderId);
      const total = o ? o.items.reduce((sum, it) => sum + (snapshot.dishes.find((d) => d.id === it.dishId)?.price || 0) * it.qty, 0) : 0;
      await db.insert("transactions", { id: uid("x"), kind: "takeaway", amount: total, by_user: byUserId, at: Date.now(), order_id: orderId, session_id: null, table_id: null });
      schedule();
    },

    async upsertRow(table, row) {
      const exists = snapshot[tableScreen(table)]?.some((r) => r.id === row.id) ?? false;
      if (exists) await db.update(TABLE_MAP[table], row.id, toDbRow(table, row));
      else await db.insert(TABLE_MAP[table], toDbRow(table, row));
      schedule();
    },

    async deleteRow(table, id) {
      await db.remove(TABLE_MAP[table], id);
      schedule();
    },

    async deleteOrder(id) {
      await db.update("orders", id, { status: "delivered" });
      schedule();
    },

    async reset() {
      await db.rpc("reset_all");
      schedule();
    },
  };

  return engine;
}

const TABLE_MAP = { tables: "tables_room", dishes: "dishes", staff: "staff", sessions: "sessions", orders: "orders", transactions: "transactions" };
function tableScreen(key) { return key; }
function toDbRow(table, row) {
  if (table === "tables") return { id: row.id, name: row.name, seats: row.seats, area: row.area };
  if (table === "sessions") return { id: row.id, table_id: row.tableId, waiter_id: row.waiterId, opened_at: row.openedAt, closed_at: row.closedAt };
  return { ...row, password: row.password || "" };
}