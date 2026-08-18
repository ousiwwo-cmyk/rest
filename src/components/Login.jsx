import { useState } from "react";
import { useStore } from "../store/StoreContext";
import { BrandMark } from "./ui";
import Star from "./Star";

const DEMO = [
  { role: "waiter", u: "amir", p: "1234" },
  { role: "cashier", u: "karima", p: "1234" },
  { role: "manager", u: "nabil", p: "1234" },
];

export default function Login({ title = "تسجيل الدخول" }) {
  const store = useStore();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const user = store.login(u, p);
    if (!user) setErr("اسم المستخدم أو كلمة المرور غير صحيحة");
  };

  return (
    <div className="login-wrap fade-in">
      <form className="login-card" onSubmit={submit}>
        <div className="head">
          <BrandMark />
          <h1>{title}</h1>
          <p style={{ color: "var(--fham-3)", fontSize: 14 }}>دخول مخصص للأطراف الداخلية</p>
        </div>
        <div className="field" style={{ marginBottom: 12 }}>
          <label htmlFor="lg-u">اسم المستخدم</label>
          <input id="lg-u" className="input" value={u} onChange={(e) => setU(e.target.value)} placeholder="username" autoComplete="username" />
        </div>
        <div className="field" style={{ marginBottom: 16 }}>
          <label htmlFor="lg-p">كلمة المرور</label>
          <input id="lg-p" className="input" type="password" value={p} onChange={(e) => setP(e.target.value)} placeholder="••••••" autoComplete="current-password" />
        </div>
        {err && (
          <p className="pill pill-felfel" style={{ marginBottom: 12 }}>{err}</p>
        )}
        <button className="btn btn-primary btn-lg btn-block" type="submit">
          <Star size={16} color="#fff" />
          دخول
        </button>
        <div style={{ marginTop: 18, display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
          {DEMO.map((d) => (
            <button key={d.role} type="button" className="demo-chip" onClick={() => { setU(d.u); setP(d.p); setErr(""); }}>
              {d.role === "waiter" ? "نادل" : d.role === "cashier" ? "كاشير" : "مدير"} (تجريبي)
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}