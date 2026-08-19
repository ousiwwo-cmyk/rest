-- ============================================================
--  القصبة البيضاء — مخطط قاعدة بيانات Supabase
--  شغّل هذا الملف كاملاً في: Dashboard > SQL Editor > New query
--  ثم فعّل Realtime من Realtime > Tables (انظر الملاحظة أسفله)
-- ============================================================

create extension if not exists "pgcrypto";

-- ——— تسلسل أرقام الطلبات ———
create sequence if not exists public.order_no_seq start with 2000;

-- ——— الجدول الجذر: الفئات ———
create table if not exists public.categories (
  id text primary key,
  name text not null
);

-- ——— الأطباق ———
create table if not exists public.dishes (
  id text primary key,
  cat text not null references public.categories(id) on delete cascade,
  name text not null,
  "desc" text not null default '',
  price int not null check (price >= 0),
  art text not null default '',
  avail boolean not null default true,
  popular boolean not null default false
);

-- ——— الطاولات (tables_ حتى لا تتعارض مع كلمة Postgres) ———
create table if not exists public.tables_room (
  id text primary key,
  name text not null,
  seats int not null default 4,
  area text not null default ''
);

-- ——— الموظفون ———
create table if not exists public.staff (
  id text primary key,
  name text not null,
  role text not null check (role in ('waiter', 'cashier', 'manager')),
  username text unique not null,
  password text not null,
  active boolean not null default true
);

-- ——— الجلسات ———
create table if not exists public.sessions (
  id text primary key,
  table_id text references public.tables_room(id) on delete cascade,
  waiter_id text references public.staff(id) on delete set null,
  opened_at bigint not null,
  closed_at bigint default null
);

-- ——— الطلبات ———
create table if not exists public.orders (
  id text primary key,
  no bigint not null default nextval('public.order_no_seq'),
  type text not null check (type in ('dinein', 'takeaway')),
  channel text not null,
  status text not null check (status in ('sent', 'preparing', 'ready', 'delivered')),
  created_at bigint not null,
  table_id text,
  session_id text,
  takeaway jsonb,
  customer_id text default null
);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_session_idx on public.orders (session_id);

-- ——— مكوّنات الطلب ———
create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete cascade,
  dish_id text not null references public.dishes(id),
  qty int not null check (qty > 0),
  note text not null default '',
  position int not null default 0
);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- ——— الحركات المالية ———
create table if not exists public.transactions (
  id text primary key,
  kind text not null check (kind in ('dinein', 'takeaway')),
  amount int not null,
  by_user text,
  at bigint not null,
  order_id text,
  session_id text,
  table_id text
);

-- ——— إغلاق الجلسة بشكل ذرّي (تحديث + تسليم + حركة مالية) ———
create or replace function public.close_session(p_session_id text, p_by text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_table text;
  v_now bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  select coalesce(sum(it.qty * d.price), 0)
    into v_total
    from public.orders o
    join public.order_items it on it.order_id = o.id
    join public.dishes d on d.id = it.dish_id
   where o.session_id = p_session_id
     and o.status <> 'delivered';

  select table_id into v_table from public.sessions where id = p_session_id;

  update public.sessions set closed_at = v_now where id = p_session_id;
  update public.orders  set status = 'delivered' where session_id = p_session_id;

  if v_total > 0 then
    insert into public.transactions (kind, amount, by_user, at, session_id, table_id)
    values ('dinein', v_total, p_by, v_now, p_session_id, v_table);
  end if;
end;
$$;

-- ============================================================
--  RLS: سياسات مفتوحة لأغراض العرض التجريبي فقط.
--  في الإنتاج قيّدها لاحقاً (دورات محددة، تحقق من هوية الجهاز...).
-- ============================================================
alter table public.categories    enable row level security;
alter table public.dishes        enable row level security;
alter table public.tables_room   enable row level security;
alter table public.staff         enable row level security;
alter table public.sessions      enable row level security;
alter table public.orders        enable row level security;
alter table public.order_items   enable row level security;
alter table public.transactions  enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'categories', 'dishes', 'tables_room', 'staff',
    'sessions', 'orders', 'order_items', 'transactions'
  ] loop
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = t and policyname = 'demo_all'
    ) then
      execute format(
        'create policy demo_all on public.%I for all using (true) with check (true)',
        t
      );
    end if;
  end loop;
end;
$$;

-- ============================================================
--  Realtime — شغّل هذا القسم أو فعّل يدوياً من:
--  Dashboard > Realtime > Tables > أضف الجداول الثمانية.
--  (القسم آمن للتشغيل المتكرر: يتخطى الجداول المضافة مسبقاً.)
-- ============================================================
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array[
      'categories', 'dishes', 'tables_room', 'staff',
      'sessions', 'orders', 'order_items', 'transactions'
    ] loop
      if not exists (
        select 1
        from pg_publication p
        join pg_publication_rel pr on pr.prpubid = p.oid
        join pg_class c on c.oid = pr.prrelid
        where p.pubname = 'supabase_realtime' and c.relname = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end;
$$;

-- ============================================================
--  بيانات البذرة (نفس بيانات النسخة التجريبية المحلية)
-- ============================================================

insert into public.categories (id, name) values
  ('soups', 'الشوربات'),
  ('couscous', 'الكُسْكُس'),
  ('tajine', 'الطواجن'),
  ('grills', 'المشويات'),
  ('trad', 'أطباق تقليدية'),
  ('drinks', 'العصائر والمشروبات'),
  ('desserts', 'الحلويات')
on conflict (id) do nothing;

insert into public.dishes (id, cat, name, "desc", price, art, avail, popular) values
  ('jari', 'soups', 'شوربة جاري', 'شوربة بلدية بالكرعة والكفتة.', 600, 'soup', true, true),
  ('chorba', 'soups', 'شوربة الحريرة', 'باللحم الأحمر والكسبرة مع ربع طابون.', 650, 'soup', true, false),
  ('adas', 'soups', 'شوربة العدس', 'عدس أصفر بالكمون والليمون.', 550, 'soup', true, false),
  ('c-lham', 'couscous', 'كسكس باللحم', 'كسكس بالبُخار ومندي اللحم والخضر.', 1800, 'couscous', true, true),
  ('c-djaj', 'couscous', 'كسكس بالدجاج', 'دجاج مدهّن وحمّص وكرعة.', 1600, 'couscous', true, false),
  ('c-adas', 'couscous', 'كسكس بالعدس', 'كسكس صيامي بالعدس والبصل.', 1100, 'couscous', true, false),
  ('t-zitoun', 'tajine', 'طاجين الزيتون', 'لحم هبر بالزيتون والسلطوق.', 1500, 'tajine', true, false),
  ('t-kefta', 'tajine', 'طاجين الكفتة', 'كفتة مدلّعة مع البيض والطماطم.', 1400, 'tajine', true, false),
  ('t-bar9ou9', 'tajine', 'طاجين البرقوق', 'لحم حمراء بالبرقوق واللوز.', 1700, 'tajine', true, false),
  ('mechoui', 'grills', 'مشوي الحمية', 'شواء بلدي على الفحم.', 2200, 'grill', true, true),
  ('kefta-fire', 'grills', 'كفتة مشوية', 'كفتة بالكسبرة والثوم على أعواد.', 1500, 'grill', true, false),
  ('djaj-jamr', 'grills', 'دجاج على الجمر', 'دجاج مصليّ بالزعتر والليمون.', 1900, 'grill', false, false),
  ('recht a', 'trad', 'الرشتة', 'رشتة بيضاء باللحم والكرعة.', 1400, 'trad', true, true),
  ('tchoutchouka', 'trad', 'الشخشوخة', 'شخشوخة باللحمة وصلصة الطماطم.', 1500, 'trad', false, false),
  ('bourek', 'trad', 'بوراك', 'بوراك رقيق بالكفتة والبيض (4 قطع).', 900, 'trad', true, false),
  ('mhadjeb', 'trad', 'المحاجب', 'مْحاجب بالطماطم والفلفل (قطعتان).', 700, 'trad', true, false),
  ('atay', 'drinks', 'شاي النعناع', 'أتاي منفوخ بالنعناع الطازج.', 250, 'drink', true, false),
  ('limonada', 'drinks', 'ليموناضة بالنعناع', 'عصر ليمون طازج وسكّر قصب.', 350, 'drink', true, false),
  ('jellab', 'drinks', 'جلاب', 'جلاب المنقعة بالزهر والصنوبر.', 300, 'drink', true, false),
  ('qahwa', 'drinks', 'قهوة قصبة', 'قهوة محمصة بمهارة.', 250, 'drink', true, false),
  ('baklawa', 'desserts', 'باقلافة', 'باقلافة بالفستق والعسل.', 450, 'dessert', true, false),
  ('gb-el-ghazal', 'desserts', 'كعب الغزال', 'عجين باللوز على شكل قمر.', 400, 'dessert', true, false),
  ('qtaif', 'desserts', 'قطايف بالعسل', 'قطايف مقلية محشوة باللوز.', 500, 'dessert', true, false)
on conflict (id) do nothing;

insert into public.tables_room (id, name, seats, area) values
  ('t1', 'طاولة 01', 2, 'الصالة'), ('t2', 'طاولة 02', 2, 'الصالة'),
  ('t3', 'طاولة 03', 4, 'الصالة'), ('t4', 'طاولة 04', 4, 'الصالة'),
  ('t5', 'طاولة 05', 4, 'الصالة'), ('t6', 'طاولة 06', 4, 'الصالة'),
  ('t7', 'طاولة 07', 6, 'الصالة'), ('t8', 'طاولة 08', 6, 'الصالة'),
  ('t9', 'طاولة 09', 6, 'الطابق الأول'), ('t10', 'طاولة 10', 8, 'الطابق الأول'),
  ('t11', 'طاولة 11', 8, 'الطابق الأول'), ('t12', 'طاولة 12', 8, 'الطابق الأول'),
  ('t13', 'طاولة 13', 10, 'الطابق الأول'), ('t14', 'طاولة 14', 10, 'الطابق الأول')
on conflict (id) do nothing;

insert into public.staff (id, name, role, username, password, active) values
  ('u1', 'أمير ب.', 'waiter', 'amir', '1234', true),
  ('u2', 'سفيان م.', 'waiter', 'sofiane', '1234', true),
  ('u3', 'كريمة ز.', 'cashier', 'karima', '1234', true),
  ('u4', 'نبيل ش.', 'manager', 'nabil', '1234', true),
  ('u5', 'ياسمين ر.', 'waiter', 'yasmin', '1234', false)
on conflict (id) do nothing;

-- ——— جلسات وطلبات تجريبية (اختياري؛ احذفها لتشغيل نظيف) ———
insert into public.sessions (id, table_id, waiter_id, opened_at) values
  ('s1', 't2', 'u1', (extract(epoch from now()) * 1000)::bigint - 42 * 60000),
  ('s2', 't5', 'u1', (extract(epoch from now()) * 1000)::bigint - 78 * 60000),
  ('s3', 't8', 'u2', (extract(epoch from now()) * 1000)::bigint - 25 * 60000),
  ('s4', 't11', 'u2', (extract(epoch from now()) * 1000)::bigint - 8 * 60000)
on conflict (id) do nothing;

insert into public.orders (id, no, type, channel, status, created_at, table_id, session_id) values
  ('o1', 1041, 'dinein', 'customer', 'preparing', (extract(epoch from now()) * 1000)::bigint - 26 * 60000, 't2', 's1'),
  ('o2', 1042, 'dinein', 'customer', 'ready', (extract(epoch from now()) * 1000)::bigint - 12 * 60000, 't5', 's2'),
  ('o3', 1043, 'dinein', 'waiter', 'preparing', (extract(epoch from now()) * 1000)::bigint - 9 * 60000, 't8', 's3'),
  ('o4', 1044, 'dinein', 'customer', 'sent', (extract(epoch from now()) * 1000)::bigint - 4 * 60000, 't11', 's4')
on conflict (id) do nothing;

insert into public.order_items (order_id, dish_id, qty, note, position) values
  ('o1', 'c-lham', 2, '', 0), ('o1', 'atay', 2, 'بدون سكر', 1),
  ('o2', 'recht a', 1, '', 0), ('o2', 't-zitoun', 1, 'قليل الملح', 1), ('o2', 'limonada', 2, '', 2),
  ('o3', 'mechoui', 1, 'نصف كيلو، مشوي ناشف', 0), ('o3', 'bourek', 2, '', 1), ('o3', 'jellab', 1, '', 2),
  ('o4', 'c-djaj', 1, '', 0), ('o4', 'atay', 1, 'مغربي', 1);

insert into public.transactions (id, kind, amount, by_user, at) values
  ('x1', 'takeaway', 2450, 'u3', (extract(epoch from now()) * 1000)::bigint - 3 * 3600000),
  ('x2', 'dinein', 3850, 'u1', (extract(epoch from now()) * 1000)::bigint - 2 * 3600000),
  ('x3', 'takeaway', 1750, 'u3', (extract(epoch from now()) * 1000)::bigint - 90 * 60000)
on conflict (id) do nothing;

-- ============================================================
--  تصفير البيانات من داخل التطبيق («زر تصفير» في لوحة المدير)
--  بعد تشغيلها تبقى الجداول فارغة؛ أعد تشغيل schema.sql لإعادة البذرة.
-- ============================================================
create or replace function public.reset_all()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.order_items;
  delete from public.orders;
  delete from public.sessions;
  delete from public.transactions;
  delete from public.tables_room;
  delete from public.staff;
  delete from public.dishes;
  delete from public.categories;
end;
$$;