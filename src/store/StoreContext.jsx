import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { seedData } from "./data";
import { uid } from "./utils";
import { hasSupabase } from "../lib/supabase";
import { createSyncEngine } from "./sync";

const StoreCtx = createContext(null);
const LS_KEY = "casba-state-v1";
const USER_KEY = "casba-user";

function localLoad() {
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

function loadUserId() {
  try {
    return JSON.parse(sessionStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(() => (hasSupabase ? null : localLoad()));
  const [cart, setCart] = useState({});
  const [tableCtx, setTableCtx] = useState(null);
  const [userId, setUserId] = useState(loadUserId);
  const [myOrders, setMyOrders] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("casba-myorders") || "[]");
    } catch {
      return [];
    }
  });
  const engineRef = useRef(null);

  useEffect(() => {
    if (!hasSupabase) return;
    const engine = createSyncEngine();
    engineRef.current = engine;
    const off = engine.on((s, ready) => {
      if (ready) setState(s);
    });
    engine.mount();
    return () => {
      off();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(USER_KEY, JSON.stringify(userId));
    } catch {
      /* تجاهل */
    }
  }, [userId]);

  useEffect(() => {
    try {
      localStorage.setItem("casba-myorders", JSON.stringify(myOrders));
    } catch {
      /* تجاهل */
    }
  }, [myOrders]);

  useEffect(() => {
    if (!hasSupabase && state) {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(state));
      } catch {
        /* تجاهل */
      }
    }
  }, [state]);

  const user = useMemo(
    () => (userId ? state?.staff?.find((s) => s.id === userId) || null : null),
    [userId, state]
  );

  const patch = (fn) => setState((prev) => fn(prev));
  const remote = () => engineRef.current;

  const api = useMemo(() => {
    const s = state;

    const nextNo = () => (s ? s.orders.reduce((m, o) => Math.max(m, o.no || 0), 1000) + 1 : 1000 + myOrders.length + 1);

    return {
      state: s,
      user,
      cart,
      tableCtx,
      myOrders,

      login: (username, password) => {
        const u = s?.staff.find(
          (x) => x.username === username.trim().toLowerCase() && x.password === password
        );
        if (u && u.active) {
          setUserId(u.id);
          return u;
        }
        return null;
      },
      logout: () => setUserId(null),

      /* ——— سلة الزبون (محلية لكل جهاز) ——— */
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
        const now = Date.now();
        const isDine = !!tableCtx;
        let sessionId = null;
        let createdSession = null;
        if (isDine) {
          const ex = s.sessions.find((x) => x.tableId === tableCtx && !x.closedAt);
          if (ex) sessionId = ex.id;
          else {
            sessionId = uid("s");
            createdSession = { id: sessionId, tableId: tableCtx, waiterId: null, openedAt: now, closedAt: null };
          }
        }
        const order = {
          id: uid("o"),
          no: nextNo(),
          type: isDine ? "dinein" : "takeaway",
          tableId: isDine ? tableCtx : undefined,
          sessionId,
          channel: "customer",
          status: "sent",
          createdAt: now,
          items,
          takeaway: !isDine && takeawayName ? { name: takeawayName } : undefined,
        };
        patch((prev) => ({
          ...prev,
          sessions: createdSession ? [...prev.sessions, createdSession] : prev.sessions,
          orders: [...prev.orders, order],
        }));
        setMyOrders((m) => [...m, order.id]);
        setCart({});
        const r = remote();
        if (r) {
          if (createdSession) r.openSession(createdSession);
          r.placeOrder(order, items);
        }
        return order;
      },

      placeTakeawayOrder: (items, name, channel) => {
        const order = {
          id: uid("o"),
          no: nextNo(),
          type: "takeaway",
          channel,
          status: "sent",
          createdAt: Date.now(),
          takeaway: { name },
          items,
        };
        patch((prev) => ({ ...prev, orders: [...prev.orders, order] }));
        const r = remote();
        if (r) r.placeOrder(order, items);
        return order;
      },

      setOrderStatus: (orderId, status) => {
        patch((prev) => ({
          ...prev,
          orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
        }));
        remote()?.setOrderStatus(orderId, status);
      },

      /* ——— الجلسات ——— */
      openSession: (tableId, waiterId) => {
        const sid = uid("s");
        const ses = { id: sid, tableId, waiterId, openedAt: Date.now(), closedAt: null };
        patch((prev) => ({ ...prev, sessions: [...prev.sessions, ses] }));
        remote()?.openSession(ses);
        return sid;
      },
      closeSession: (sessionId, byUserId) => {
        const ses = s?.sessions.find((x) => x.id === sessionId);
        if (!ses || ses.closedAt) return;
        const sOrders = s.orders.filter((o) => o.sessionId === sessionId && o.status !== "delivered");
        const total = sOrders.reduce((sum, o) => sum + o.items.reduce((a, it) => a + (s.dishes.find((d) => d.id === it.dishId)?.price || 0) * it.qty, 0), 0);
        const now = Date.now();
        patch((prev) => ({
          ...prev,
          sessions: prev.sessions.map((x) => (x.id === sessionId ? { ...x, closedAt: now } : x)),
          orders: prev.orders.map((o) => (o.sessionId === sessionId ? { ...o, status: "delivered" } : o)),
          transactions: [
            ...prev.transactions,
            { id: uid("x"), kind: "dinein", sessionId, tableId: ses.tableId, amount: total, by: byUserId, at: now },
          ],
        }));
        remote()?.closeSession(sessionId, byUserId);
      },

      settleTakeaway: (orderId, byUserId) => {
        const sOrders = s?.orders || [];
        const items = sOrders.find((o) => o.id === orderId)?.items || [];
        const total = items.reduce((a, it) => a + (s.dishes.find((d) => d.id === it.dishId)?.price || 0) * it.qty, 0);
        const now = Date.now();
        patch((prev) => ({
          ...prev,
          orders: prev.orders.map((x) => (x.id === orderId ? { ...x, status: "delivered" } : x)),
          transactions: [
            ...prev.transactions,
            { id: uid("x"), kind: "takeaway", orderId, amount: total, by: byUserId, at: now },
          ],
        }));
        remote()?.settleTakeaway(orderId, byUserId);
      },

      /* ——— القائمة ——— */
      upsertDish: (dish) => {
        patch((prev) => {
          const exists = prev.dishes.some((d) => d.id === dish.id);
          return { ...prev, dishes: exists ? prev.dishes.map((d) => (d.id === dish.id ? dish : d)) : [...prev.dishes, dish] };
        });
        remote()?.upsertRow("dishes", dish);
      },
      deleteDish: (id) => {
        patch((prev) => ({ ...prev, dishes: prev.dishes.filter((d) => d.id !== id) }));
        remote()?.deleteRow("dishes", id);
      },

      /* ——— الطاولات ——— */
      upsertTable: (table) => {
        patch((prev) => {
          const exists = prev.tables.some((t) => t.id === table.id);
          return { ...prev, tables: exists ? prev.tables.map((t) => (t.id === table.id ? table : t)) : [...prev.tables, table] };
        });
        remote()?.upsertRow("tables", table);
      },
      deleteTable: (id) => {
        patch((prev) => ({ ...prev, tables: prev.tables.filter((t) => t.id !== id) }));
        remote()?.deleteRow("tables", id);
      },

      /* ——— الموظفون ——— */
      upsertStaff: (st) => {
        patch((prev) => {
          const exists = prev.staff.some((x) => x.id === st.id);
          return { ...prev, staff: exists ? prev.staff.map((x) => (x.id === st.id ? st : x)) : [...prev.staff, st] };
        });
        remote()?.upsertRow("staff", st);
      },
      toggleStaffActive: (id) => {
        const cur = s?.staff.find((x) => x.id === id);
        patch((prev) => ({
          ...prev,
          staff: prev.staff.map((x) => (x.id === id ? { ...x, active: !x.active } : x)),
        }));
        if (cur) remote()?.upsertRow("staff", { ...cur, active: !cur.active });
      },
      deleteStaff: (id) => {
        patch((prev) => ({ ...prev, staff: prev.staff.filter((x) => x.id !== id) }));
        remote()?.deleteRow("staff", id);
      },

      reset: () => {
        if (remote()) {
          setState(null);
          remote().reset();
        } else {
          setState(seedData());
        }
        setCart({});
        setMyOrders([]);
        setUserId(null);
      },
    };
  }, [state, cart, tableCtx, myOrders, userId, user]);

  const derived = useMemo(() => {
    const sessions = state?.sessions || [];
    const orders = state?.orders || [];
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
  }, [state]);

  if (hasSupabase && !state) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f6f1e6", color: "#85939a", fontWeight: 700, fontFamily: "Tajawal, sans-serif" }}>
        جارٍ التحميل من قاعدة البيانات…
      </div>
    );
  }

  return <StoreCtx.Provider value={{ ...api, ...derived, loading: hasSupabase && !state }}>{children}</StoreCtx.Provider>;
}

// oxlint-disable-next-line only-export-components — hook مخرَج من ملف مزوّد السياق
export const useStore = () => useContext(StoreCtx);