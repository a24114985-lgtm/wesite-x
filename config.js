/* ============================================================
   Flavor Street — config.js
   Business: Flavor Street | Theme: Dark Luxury & Warm Gold
   ------------------------------------------------------------
   SETUP (2 minute):
   1. Supabase me naya project banao.
   2. Supabase Dashboard > SQL Editor me neeche wala poora SQL
      paste kar ke RUN karo (yehi SQL admin dashboard me bhi
      "Copy SQL" button se mil jayega).
   3. Supabase Dashboard > Authentication > Providers > Email >
      "Allow new users to sign up" ko OFF karo.
   4. Authentication > Users > Add user se owner ka email + password
      banao. Us user ki UUID copy karo.
   5. SQL Editor me ye chalao (apni UUID dalo):
      insert into public.admin_owners (user_id, email)
      values ('PASTE-OWNER-UUID-HERE', 'owner@email.com');
   6. Neeche SUPABASE_URL aur SUPABASE_ANON_KEY me apni values dalo.
   7. service_role key KABHI frontend me mat dalo.
   ============================================================ */

/* ============================================================
   SUPABASE SQL — POORA SCHEMA + RLS (SQL Editor me paste karo)
   ------------------------------------------------------------
   -- Extensions
   create extension if not exists "pgcrypto";

   -- 1) OWNERS TABLE
   create table if not exists public.admin_owners (
     user_id uuid primary key references auth.users(id) on delete cascade,
     email text not null,
     created_at timestamptz default now()
   );

   -- 2) CONTENT TABLE (sab kuch isi me: categories, menu, deals, menu_card, updates, reviews, settings)
   create table if not exists public.content (
     id uuid primary key default gen_random_uuid(),
     kind text not null check (kind in ('category','menu_item','deal','menu_card','update','review','settings')),
     title text,
     description text,
     price numeric(10,2),
     image_url text,
     video_url text,
     category_id uuid,
     category_name text,
     is_active boolean default true,
     status text default 'approved' check (status in ('pending','approved','rejected')),
     rating int check (rating between 1 and 5),
     author_name text,
     sort_order int default 0,
     data jsonb default '{}'::jsonb,
     created_at timestamptz default now(),
     updated_at timestamptz default now()
   );

   create index if not exists idx_content_kind on public.content(kind);
   create index if not exists idx_content_status on public.content(status);
   create index if not exists idx_content_active on public.content(is_active);
   create index if not exists idx_content_created on public.content(created_at desc);

   -- updated_at auto-update
   create or replace function public.set_updated_at()
   returns trigger language plpgsql as $$
   begin new.updated_at = now(); return new; end; $$;
   drop trigger if exists trg_content_updated on public.content;
   create trigger trg_content_updated
     before update on public.content
     for each row execute function public.set_updated_at();

   -- RLS ON
   alter table public.content enable row level security;
   alter table public.admin_owners enable row level security;

   -- Purani policies saf karo (dobara run karne par error na aaye)
   drop policy if exists "Public read approved content" on public.content;
   drop policy if exists "Owners read all content" on public.content;
   drop policy if exists "Public insert pending review" on public.content;
   drop policy if exists "Owners insert content" on public.content;
   drop policy if exists "Owners update content" on public.content;
   drop policy if exists "Owners delete content" on public.content;
   drop policy if exists "Owners read own row" on public.admin_owners;
   drop policy if exists "Owners read admin_owners" on public.admin_owners;

   -- PUBLIC: sirf approved content parh sakta hai.
   -- Reviews me sirf approved wali dikhengi, pending/rejected nahi.
   create policy "Public read approved content" on public.content
     for select using (kind <> 'review' or status = 'approved');

   -- OWNER: sab kuch dekh sakta hai (pending reviews samet)
   create policy "Owners read all content" on public.content
     for select using (exists (select 1 from public.admin_owners where user_id = auth.uid()));

   -- PUBLIC: sirf pending review bhej sakta hai, aur kuch insert nahi kar sakta
   create policy "Public insert pending review" on public.content
     for insert with check (kind = 'review' and status = 'pending');

   -- OWNER: koi bhi content insert kar sakta hai
   create policy "Owners insert content" on public.content
     for insert with check (exists (select 1 from public.admin_owners where user_id = auth.uid()));

   -- OWNER: update
   create policy "Owners update content" on public.content
     for update using (exists (select 1 from public.admin_owners where user_id = auth.uid()))
     with check (exists (select 1 from public.admin_owners where user_id = auth.uid()));

   -- OWNER: delete
   create policy "Owners delete content" on public.content
     for delete using (exists (select 1 from public.admin_owners where user_id = auth.uid()));

   -- ADMIN_OWNERS: sirf owner apni row dekh sakta hai
   create policy "Owners read own row" on public.admin_owners
     for select using (user_id = auth.uid());

   -- SETTINGS: agar settings row nahi hai to ye seed row banao (optional)
   -- insert into public.content (kind, title, data) values
   -- ('settings','Store Settings','{"whatsapp":"923001234567","address":"Main Boulevard, Gojra, Punjab","maps_link":"https://maps.google.com/?q=Flavor+Street+Gojra","radius_km":8,"min_order":500,"max_order":15000,"hours":{"Mon":{"open":"12:00","close":"23:00","closed":false},"Tue":{"open":"12:00","close":"23:00","closed":false},"Wed":{"open":"12:00","close":"23:00","closed":false},"Thu":{"open":"12:00","close":"23:00","closed":false},"Fri":{"open":"12:00","close":"23:30","closed":false},"Sat":{"open":"12:00","close":"23:30","closed":false},"Sun":{"open":"12:00","close":"23:00","closed":false}}}')
   -- on conflict do nothing;
   ============================================================ */

window.FLAVOR_CONFIG = {
  businessName: "Flavor Street",
  tagline: "Street Food, Premium Taste",
  heroTitle: "Street Food,",
  heroTitleGold: "Premium Taste.",
  heroSubtitle: "Fresh BBQ, juicy burgers, oven-hot pizza aur bakery ke meethay — sab kuch ek hi jagah, garam aur fresh. Abhi order karo, garma-garam delivery pao.",
  heroBadge: "★ 4.9 • 2,400+ Happy Customers",
  currency: "Rs. ",
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_KEY",
  whatsappNumber: "923001234567",
  address: "Main Boulevard, Gojra, Punjab, Pakistan",
  mapsLink: "https://maps.google.com/?q=Flavor+Street+Gojra",
  heroBackgroundImage: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1600&q=80",
  faviconUrl: "",
  logoUrl: "",
  menuCardImage: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
  deliveryRadiusKm: 8,
  minOrder: 500,
  maxOrder: 15000,
  deliveryFee: 150,
  freeDeliveryAbove: 3000,
  hours: {
    Mon: { open: "12:00", close: "23:00", closed: false },
    Tue: { open: "12:00", close: "23:00", closed: false },
    Wed: { open: "12:00", close: "23:00", closed: false },
    Thu: { open: "12:00", close: "23:00", closed: false },
    Fri: { open: "12:00", close: "23:30", closed: false },
    Sat: { open: "12:00", close: "23:30", closed: false },
    Sun: { open: "12:00", close: "23:00", closed: false }
  },
  theme: {
    bg: "#0e0c0a",
    card: "#1a1510",
    card2: "#221b14",
    gold: "#d9a441",
    goldLight: "#f0c75e",
    cream: "#f7ecd7",
    muted: "#b8a88e",
    line: "#2e261d"
  }
};

window.SUPABASE_SETUP_SQL = `-- Flavor Street — Supabase Setup (SQL Editor me paste kar ke RUN karo)
-- Pehle: Authentication > Providers > Email > "Allow new users to sign up" OFF karo
-- Phir: Auth > Users me owner banao, phir neeche wali insert me uski UUID dalo

create extension if not exists "pgcrypto";

create table if not exists public.admin_owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz default now()
);

create table if not exists public.content (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('category','menu_item','deal','menu_card','update','review','settings')),
  title text, description text, price numeric(10,2),
  image_url text, video_url text, category_id uuid, category_name text,
  is_active boolean default true,
  status text default 'approved' check (status in ('pending','approved','rejected')),
  rating int check (rating between 1 and 5), author_name text,
  sort_order int default 0, data jsonb default '{}'::jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create index if not exists idx_content_kind on public.content(kind);
create index if not exists idx_content_status on public.content(status);
create index if not exists idx_content_active on public.content(is_active);
create index if not exists idx_content_created on public.content(created_at desc);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists trg_content_updated on public.content;
create trigger trg_content_updated before update on public.content for each row execute function public.set_updated_at();

alter table public.content enable row level security;
alter table public.admin_owners enable row level security;

drop policy if exists "Public read approved content" on public.content;
drop policy if exists "Owners read all content" on public.content;
drop policy if exists "Public insert pending review" on public.content;
drop policy if exists "Owners insert content" on public.content;
drop policy if exists "Owners update content" on public.content;
drop policy if exists "Owners delete content" on public.content;
drop policy if exists "Owners read own row" on public.admin_owners;

create policy "Public read approved content" on public.content for select using (kind <> 'review' or status = 'approved');
create policy "Owners read all content" on public.content for select using (exists (select 1 from public.admin_owners where user_id = auth.uid()));
create policy "Public insert pending review" on public.content for insert with check (kind = 'review' and status = 'pending');
create policy "Owners insert content" on public.content for insert with check (exists (select 1 from public.admin_owners where user_id = auth.uid()));
create policy "Owners update content" on public.content for update using (exists (select 1 from public.admin_owners where user_id = auth.uid())) with check (exists (select 1 from public.admin_owners where user_id = auth.uid()));
create policy "Owners delete content" on public.content for delete using (exists (select 1 from public.admin_owners where user_id = auth.uid()));
create policy "Owners read own row" on public.admin_owners for select using (user_id = auth.uid());

-- Owner banane ke baad ye chalao (UUID badlo):
-- insert into public.admin_owners (user_id, email) values ('PASTE-OWNER-UUID-HERE', 'owner@email.com');
`;