export const CATEGORIES = [
  { id: "soups", name: "الشوربات" },
  { id: "couscous", name: "الكُسْكُس" },
  { id: "tajine", name: "الطواجن" },
  { id: "grills", name: "المشويات" },
  { id: "trad", name: "أطباق تقليدية" },
  { id: "drinks", name: "العصائر والمشروبات" },
  { id: "desserts", name: "الحلويات" },
];

export const DISHES = [
  { id: "jari", cat: "soups", name: "شوربة جاري", desc: "شوربة بلدية بالكرعة، مطّيحة، وكرات الكفتة الدقيقة.", price: 600, art: "soup", avail: true, popular: true },
  { id: "chorba", cat: "soups", name: "شوربة الحريرة", desc: "باللحم الأحمر، الطماطم، والكسبرة الطازجة تقدّم مع ربع طابون.", price: 650, art: "soup", avail: true },
  { id: "adas", cat: "soups", name: "شوربة العدس", desc: "عدس أصفر بالكمون والليمون، دافئة وخفيفة.", price: 550, art: "soup", avail: true },

  { id: "c-lham", cat: "couscous", name: "كسكس باللحم", desc: "كسكس بالبُخار ومندي اللحم والخضر الموسمية، تحفة القصبة.", price: 1800, art: "couscous", avail: true, popular: true },
  { id: "c-djaj", cat: "couscous", name: "كسكس بالدجاج", desc: "دجاج مدهّن، حمّص، وكرعة على كسكس محبّر بالأعشاب.", price: 1600, art: "couscous", avail: true },
  { id: "c-adas", cat: "couscous", name: "كسكس بالعدس", desc: "كسكس صيامي بالعدس والبصل المقلّى، نباتي 100٪.", price: 1100, art: "couscous", avail: true },

  { id: "t-zitoun", cat: "tajine", name: "طاجين الزيتون", desc: "لحم هبر بالزيتون الأخضر والسلطوق في صلصة ذهبية.", price: 1500, art: "tajine", avail: true },
  { id: "t-kefta", cat: "tajine", name: "طاجين الكفتة", desc: "كفتة مدلّعة مع البيض والطماطم، ساخنة على الطاولة.", price: 1400, art: "tajine", avail: true },
  { id: "t-bar9ou9", cat: "tajine", name: "طاجين البرقوق", desc: "لحم حمراء بالبرقوق واللوز، طبق المناسبات.", price: 1700, art: "tajine", avail: true },

  { id: "mechoui", cat: "grills", name: "مشوي الحمية", desc: "شواء بلدي على الفحم، يُطلب مسبقاً نصف كيلو حدّه الأدنى.", price: 2200, art: "grill", avail: true, popular: true },
  { id: "kefta-fire", cat: "grills", name: "كفتة مشوية", desc: "كفتة مختونة بالكسبرة والثوم على أعواد الفحم.", price: 1500, art: "grill", avail: true },
  { id: "djaj-jamr", cat: "grills", name: "دجاج على الجمر", desc: "دجاج مصليّ بالزعتر والليمون، يُسلّم بحبّات فحم.", price: 1900, art: "grill", avail: false },

  { id: "recht a", cat: "trad", name: "الرشتة", desc: "رشتة بيضاء باللحم والكرعة، معجزة بيت القصبة.", price: 1400, art: "trad", avail: true, popular: true },
  { id: "tchoutchouka", cat: "trad", name: "الشخشوخة", desc: "شخشوخة قالمية باللحمة المفرومة وصلصة الطماطم.", price: 1500, art: "trad", avail: false },
  { id: "bourek", cat: "trad", name: "بوراك", desc: "بوراك جزائري رقيق بالكفتة والبيض والجبنة (4 قطع).", price: 900, art: "trad", avail: true },
  { id: "mhadjeb", cat: "trad", name: "المحاجب", desc: "مْحاجب طرية بالطماطم والفلفل (قطعتان).", price: 700, art: "trad", avail: true },

  { id: "atay", cat: "drinks", name: "شاي النعناع", desc: "أتاي مغريبي منفوخ بالنعناع الطازج، على طريقتنا.", price: 250, art: "drink", avail: true },
  { id: "limonada", cat: "drinks", name: "ليموناضة بالنعناع", desc: "عصر ليمون طازج، سكّر القصب، ونعناع مبرّد.", price: 350, art: "drink", avail: true },
  { id: "jellab", cat: "drinks", name: "جلاب", desc: "جلاب المنقعة بالزهر والماء الوردي والصنوبر.", price: 300, art: "drink", avail: true },
  { id: "qahwa", cat: "drinks", name: "قهوة قصبة", desc: "قهوة محمصة بمهارة، سوداء أو حلبي.", price: 250, art: "drink", avail: true },

  { id: "baklawa", cat: "desserts", name: "باقلافة", desc: "باقلافة بالفستق والعسل، دفعة يومية محدودة.", price: 450, art: "dessert", avail: true },
  { id: "gb-el-ghazal", cat: "desserts", name: "كعب الغزال", desc: "عجين باللوز على شكل قمر، حلاوى المدينة العتيقة.", price: 400, art: "dessert", avail: true },
  { id: "qtaif", cat: "desserts", name: "قطايف بالعسل", desc: "قطايف طرية مقلية، محشوة باللوز، مغموسة بالعسل.", price: 500, art: "dessert", avail: true },
];

export const TABLES = Array.from({ length: 14 }, (_, i) => ({
  id: `t${i + 1}`,
  name: `طاولة ${String(i + 1).padStart(2, "0")}`,
  seats: [2, 2, 4, 4, 4, 4, 6, 6, 6, 8, 8, 8, 10, 10][i],
  area: i < 8 ? "الصالة" : "الطابق الأول",
}));

export const STAFF = [
  { id: "u1", name: "أمير ب.", role: "waiter", username: "amir", password: "1234", active: true },
  { id: "u2", name: "سفيان م.", role: "waiter", username: "sofiane", password: "1234", active: true },
  { id: "u3", name: "كريمة ز.", role: "cashier", username: "karima", password: "1234", active: true },
  { id: "u4", name: "نبيل ش.", role: "manager", username: "nabil", password: "1234", active: true },
  { id: "u5", name: "ياسمين ر.", role: "waiter", username: "yasmin", password: "1234", active: false },
];

const MIN = 60 * 1000;
const H = 60 * MIN;

export function seedData() {
  const now = Date.now();

  const sessions = [
    { id: "s1", tableId: "t2", waiterId: "u1", openedAt: now - 42 * MIN, closedAt: null },
    { id: "s2", tableId: "t5", waiterId: "u1", openedAt: now - 78 * MIN, closedAt: null },
    { id: "s3", tableId: "t8", waiterId: "u2", openedAt: now - 25 * MIN, closedAt: null },
    { id: "s4", tableId: "t11", waiterId: "u2", openedAt: now - 8 * MIN, closedAt: null },
  ];

  const orders = [
    {
      id: "o1", no: 1041, type: "dinein", sessionId: "s1", tableId: "t2",
      channel: "customer", status: "preparing", createdAt: now - 26 * MIN,
      items: [
        { dishId: "c-lham", qty: 2, note: "" },
        { dishId: "atay", qty: 2, note: "بدون سكر" },
      ],
    },
    {
      id: "o2", no: 1042, type: "dinein", sessionId: "s2", tableId: "t5",
      channel: "customer", status: "ready", createdAt: now - 12 * MIN,
      items: [
        { dishId: "recht a", qty: 1, note: "" },
        { dishId: "t-zitoun", qty: 1, note: "قليل الملح" },
        { dishId: "limonada", qty: 2, note: "" },
      ],
    },
    {
      id: "o3", no: 1043, type: "dinein", sessionId: "s3", tableId: "t8",
      channel: "waiter", status: "preparing", createdAt: now - 9 * MIN,
      items: [
        { dishId: "mechoui", qty: 1, note: "نصف كيلو، مشوي ناشف" },
        { dishId: "bourek", qty: 2, note: "" },
        { dishId: "jellab", qty: 1, note: "" },
      ],
    },
    {
      id: "o4", no: 1044, type: "dinein", sessionId: "s4", tableId: "t11",
      channel: "customer", status: "sent", createdAt: now - 4 * MIN,
      items: [
        { dishId: "c-djaj", qty: 1, note: "" },
        { dishId: "atay", qty: 1, note: "مغربي" },
      ],
    },
    {
      id: "o5", no: 1045, type: "takeaway", channel: "cashier",
      status: "preparing", createdAt: now - 15 * MIN,
      takeaway: { name: "وحيد ع." },
      items: [
        { dishId: "kefta-fire", qty: 2, note: "" },
        { dishId: "mhadjeb", qty: 3, note: "" },
        { dishId: "qahwa", qty: 2, note: "حلبي" },
      ],
    },
    {
      id: "o6", no: 1046, type: "takeaway", channel: "cashier",
      status: "ready", createdAt: now - 6 * MIN,
      takeaway: { name: "نادية ح." },
      items: [
        { dishId: "chorba", qty: 2, note: "" },
        { dishId: "gb-el-ghazal", qty: 4, note: "" },
      ],
    },
    {
      id: "o7", no: 1047, type: "takeaway", channel: "customer",
      status: "sent", createdAt: now - 2 * MIN,
      takeaway: { name: "أسمة" },
      items: [
        { dishId: "baklawa", qty: 2, note: "علبة تقديم" },
      ],
    },
  ];

  const transactions = [
    { id: "x1", kind: "takeaway", orderId: "ox1", amount: 2450, by: "u3", at: now - 3 * H },
    { id: "x2", kind: "dinein", sessionId: "sx", tableId: "t3", amount: 3850, by: "u1", at: now - 2 * H },
    { id: "x3", kind: "takeaway", orderId: "ox2", amount: 1750, by: "u3", at: now - 90 * MIN },
    { id: "x4", kind: "dinein", sessionId: "sx2", tableId: "t1", amount: 2200, by: "u2", at: now - 50 * MIN },
    { id: "x5", kind: "takeaway", orderId: "ox3", amount: 3200, by: "u3", at: now - 20 * MIN },
  ];

  return { categories: CATEGORIES, dishes: DISHES, tables: TABLES, staff: STAFF, sessions, orders, transactions };
}