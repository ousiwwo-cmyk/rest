import { createClient } from "@supabase/supabase-js";

const env = (typeof import.meta !== "undefined" && import.meta.env) || {};
export const SUPABASE_URL = env.VITE_SUPABASE_URL || "";
export const SUPABASE_ANON = env.VITE_SUPABASE_ANON_KEY || "";
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON);

const client = hasSupabase ? createClient(SUPABASE_URL, SUPABASE_ANON) : null;

// محوّل مينيمالي بين المحرّك وقاعدة البيانات، يسهّل اختباره بمحاكاة محلية.
export const db = hasSupabase
  ? {
      async list(table) {
        const { data, error } = await client.from(table).select();
        if (error) throw error;
        return data;
      },
      async insert(table, row) {
        const { data, error } = await client.from(table).insert(row).select().single();
        if (error) throw error;
        return data;
      },
      async update(table, id, patch) {
        const { data, error } = await client.from(table).update(patch).eq("id", id).select().single();
        if (error) throw error;
        return data;
      },
      async remove(table, id) {
        const { error } = await client.from(table).delete().eq("id", id);
        if (error) throw error;
      },
      async rpc(name, payload = {}) {
        const { data, error } = await client.rpc(name, payload);
        if (error) throw error;
        return data;
      },
      subscribe(onEvent) {
        const channel = client.channel("casba-sync");
        ["categories", "dishes", "tables_room", "staff", "sessions", "orders", "order_items", "transactions"].forEach((table) => {
          channel.on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
            onEvent({ table, ...payload });
          });
        });
        channel.subscribe();
        return () => client.removeChannel(channel);
      },
    }
  : null;

export default client;