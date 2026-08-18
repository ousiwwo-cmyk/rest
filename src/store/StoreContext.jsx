import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { seedData } from "./data";
import { uid } from "./utils";

const StoreCtx = createContext(null);
const LS_KEY = "casba-state-v1";

function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.orders) return parsed;
    }
  } catch {
    /* تجاهل */
  }
  return seedData();
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(load);
  const [cart, setCart] = useState({});
  const [tableCtx, setTableCtx] = useState(null);
  const [user, setUser] = useState(null);
  const [myOrders, setMyOrders] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("casba-myorders") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch {
      /* تجاهل */
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem("casba-myorders", JSON.stringify(myOrders));
    } catch {
      /* تجاهل */
    }
  }, [myOrders]);

  const api = useMemo(() => {
    const touch = (patch) => setState((s) => (typeof patch === "function" ? patch(s) : { ...s, ...patch }));

    const findDish = (id) => state.dishes.find((d) => d.id === id);

    return {
      state,
      cart,
      user,
      tableCtx,
      myOrders,

      login: (username, password) => {
        const u = state.staff.find(
          (x) => x.username === username.trim().toLowerCase() && x.password === password
        );
        if (u && u.active) {
          setUser(u);
          return u;
        }
        return null;
      },
      logout: () => setUser(null),

      /* ——— سلة الزبون ——— */
      addToCart: (dishId, qty = 1, note = "") => {
        setCart((c) => ({
          ...c,
          [dishId]: { dishId, note, qty: (c[dishId]?.qty || 0) + qty },
        }));
      },
      setCartQty: (dishId, qty, note) => {
        setCart((c) => {
          const n = { ...c };
          if (qty <= 0) delete n[dishId];
          else n[dishId] = { dishId, qty, note: note ?? c[dishId]?.note ?? "" };
          return n;
        });
      },
      clearCart: () => setCart({}),

      setTableCtx,
      setMyOrders,

      /* ——— الطلبات ——— */
      placeOrder: (tableId, takeawayName) => {
        const items = Object.values(cart).map((i) => ({ dishId: i.dishId, qty: i.qty, note: i.note }));
        if (!items.length) return null;
        const order = {
          id: uid("o"),
          no: 1000 + state.orders.length + 1,
          type: tableCtx ? "dinein" : "takeaway",
          tableId: tableCtx || undefined,
          sessionId: tableCtx ? state.sessions.find((s) => s.tableId === tableCtx && !s.closedAt)?.id : undefined,
          channel: "customer",
          status: "sent",
          createdAt: Date.now(),
          items,
        };
        if (!tableCtx && takeawayName) order.takeaway = { name: takeawayName };
        let sessionId = order.sessionId;
        if (tableCtx && !sessionId) {
          sessionId = uid("s");
          touch((s) => ({
            ...s,
            sessions: [...s.sessions, { id: sessionId, tableId: tableCtx, waiterId: null, openedAt: Date.now(), closedAt: null }],
          }));
          order.sessionId = sessionId;
        }
        setState((s) => ({ ...s, orders: [...s.orders, order] }));
        setMyOrders((m) => [...m, order.id]);
        setCart({});
        return order;
      },

      placeTakeawayOrder: (items, name, channel) => {
        const order = {
          id: uid("o"),
          no: 1000 + state.orders.length + 1,
          type: "takeaway",
          channel,
          status: "sent",
          createdAt: Date.now(),
          takeaway: { name },
          items,
        };
        setState((s) => ({ ...s, orders: [...s.orders, order] }));
        return order;
      },

      setOrderStatus: (orderId, status) => {
        touch((s) => ({
          ...s,
          orders: s.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
        }));
      },

      /* ——— الجلسات ——— */
      openSession: (tableId, waiterId) => {
        const sid = uid("s");
        setState((s) => ({
          ...s,
          sessions: [...s.sessions, { id: sid, tableId, waiterId, openedAt: Date.now(), closedAt: null }],
        }));
        return sid;
      },
      closeSession: (sessionId, byUserId) => {
        const ses = state.sessions.find((s) => s.id === sessionId);
        if (!ses || ses.closedAt) return;
        const sOrders = state.orders.filter((o) => o.sessionId === sessionId && o.status !== "delivered");
        const total = sOrders.reduce((sum, o) => sum + o.items.reduce((a, it) => a + (findDish(it.dishId)?.price || 0) * it.qty, 0), 0);
        const now = Date.now();
        setState((s) => ({
          ...s,
          sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, closedAt: now } : x)),
          orders: s.orders.map((o) => (o.sessionId === sessionId ? { ...o, status: "delivered" } : o)),
          transactions: [
            ...s.transactions,
            { id: uid("x"), kind: "dinein", sessionId, tableId: ses.tableId, amount: total, by: byUserId, at: now },
          ],
        }));
      },

      settleTakeaway: (orderId, byUserId) => {
        const o = state.orders.find((x) => x.id === orderId);
        if (!o) return;
        const total = o.items.reduce((a, it) => a + (findDish(it.dishId)?.price || 0) * it.qty, 0);
        const now = Date.now();
        setState((s) => ({
          ...s,
          orders: s.orders.map((x) => (x.id === orderId ? { ...x, status: "delivered" } : x)),
          transactions: [
            ...s.transactions,
            { id: uid("x"), kind: "takeaway", orderId, amount: total, by: byUserId, at: now },
          ],
        }));
      },

      /* ——— القائمة ——— */
      upsertDish: (dish) => {
        setState((s) => {
          const exists = s.dishes.some((d) => d.id === dish.id);
          return {
            ...s,
            dishes: exists ? s.dishes.map((d) => (d.id === dish.id ? dish : d)) : [...s.dishes, dish],
          };
        });
      },
      deleteDish: (id) => setState((s) => ({ ...s, dishes: s.dishes.filter((d) => d.id !== id) })),

      /* ——— الطاولات ——— */
      upsertTable: (table) => {
        setState((s) => {
          const exists = s.tables.some((t) => t.id === table.id);
          return {
            ...s,
            tables: exists ? s.tables.map((t) => (t.id === table.id ? table : t)) : [...s.tables, table],
          };
        });
      },
      deleteTable: (id) => setState((s) => ({ ...s, tables: s.tables.filter((t) => t.id !== id) })),

      /* ——— الموظفون ——— */
      upsertStaff: (st) => {
        setState((s) => {
          const exists = s.staff.some((x) => x.id === st.id);
          return {
            ...s,
            staff: exists ? s.staff.map((x) => (x.id === st.id ? st : x)) : [...s.staff, st],
          };
        });
      },
      toggleStaffActive: (id) =>
        setState((s) => ({
          ...s,
          staff: s.staff.map((x) => (x.id === id ? { ...x, active: !x.active } : x)),
        })),
      deleteStaff: (id) => setState((s) => ({ ...s, staff: s.staff.filter((x) => x.id !== id) })),

      reset: () => {
        const sd = seedData();
        setState(sd);
        setCart({});
        setMyOrders([]);
        setUser(null);
      },
    };
  }, [state, cart, tableCtx, myOrders, user]);

  const derived = useMemo(() => {
    const sessions = state.sessions;
    const orders = state.orders;
    const tableState = (tableId) => {
      const ses = sessions.find((s) => s.tableId === tableId && !s.closedAt);
      if (!ses) return { status: "free", session: null };
      const pending = orders.some((o) => o.sessionId === ses.id && o.status === "sent");
      return { status: pending ? "review" : "busy", session: ses };
    };
    const openSessions = sessions.filter((s) => !s.closedAt);
    const tableOrders = (tableId) =>
      orders.filter((o) => {
        const ses = sessions.find((s) => s.id === o.sessionId);
        return o.tableId === tableId && ses && !ses.closedAt;
      });
    return { tableState, openSessions, tableOrders, orders, sessions };
  }, [state.sessions, state.orders]);

  return <StoreCtx.Provider value={{ ...api, ...derived }}>{children}</StoreCtx.Provider>;
}

// oxlint-disable-next-line only-export-components — hook مخرَج من ملف مزوّد السياق
export const useStore = () => useContext(StoreCtx);