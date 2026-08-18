import { Link } from "react-router-dom";
import { useStore } from "../../store/StoreContext";
import Star from "../../components/Star";
import "./gate.css";

const APPS = [
  {
    to: "/m/t12",
    title: "واجهة الزبون",
    desc: "الطلب من الهاتف بعد مسح QR — Mobile-first خالص",
    color: "var(--bhar)",
  },
  {
    to: "/kds",
    title: "شاشة المطبخ KDS",
    desc: "عرض جماعي للطلبات — طاولات وإمبورتر من بعيد",
    color: "var(--nhas)",
  },
  {
    to: "/waiter",
    title: "تطبيق النادل",
    desc: "طاولات، جلسات، وفواتير نقداً — دخول amir/1234",
    color: "var(--bhar)",
  },
  {
    to: "/cashier",
    title: "واجهة الكاشير",
    desc: "نقطة بيع إمبورتر + حسابات الطاولات — karima/1234",
    color: "var(--naanaa)",
  },
  {
    to: "/manager",
    title: "لوحة المدير",
    desc: "مبيعات، طاولات وQR، قائمة، موظفون، تقارير — nabil/1234",
    color: "var(--zaafran)",
  },
];

export default function Gate() {
  const store = useStore();

  return (
    <div className="gate fade-in">
      <div className="gate-card">
        <div className="gate-head">
          <span className="word">
            <Star size={34} color="var(--nhas)" />
            القصبة
          </span>
          <p>نظام إدارة مطعم جزائري — مدينة القَصبة البيضاء. جرّب الواجهات الخمس:</p>
        </div>
        <div className="gate-grid">
          {APPS.map((a) => (
            <Link to={a.to} key={a.to} className="gate-app">
              <span className="ic" style={{ background: a.color }}>
                <Star size={22} color="#fff" />
              </span>
              <h3>{a.title}</h3>
              <p>{a.desc}</p>
            </Link>
          ))}
        </div>
        <div className="gate-foot">
          <span className="gate-hint">
            البيانات تجريبية ومحفوظة في المتصفح — جرّب أن يرسل الزبون طلباً ثم شاهده في KDS والمطبخ.
          </span>
          <button className="gate-reset" onClick={store.reset}>إعادة البيانات التجريبية</button>
        </div>
      </div>
    </div>
  );
}