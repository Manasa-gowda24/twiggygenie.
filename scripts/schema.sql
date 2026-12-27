create table if not exists users (
  id serial primary key,
  email text unique,
  password_hash text,
  address text,
  city text not null,
  lat double precision not null,
  lng double precision not null,
  diet text not null check (diet in ('veg','jain','eggetarian','nonveg')),
  allergens text[] not null default '{}',
  budget int not null default 500
);
create table if not exists tokens (
  token_hash text primary key,
  user_id int not null references users(id)
);
create table if not exists restaurants (
  id text primary key,
  name text not null,
  city text not null,
  cuisine text not null,
  description text,
  lat double precision not null,
  lng double precision not null,
  rating real,
  open_hours text,
  is_open boolean not null,
  price_band int
);
create table if not exists dishes (
  id text primary key,
  restaurant_id text not null references restaurants(id),
  name text not null,
  veg_type text not null,
  jain_friendly boolean not null,
  spice_level int not null,
  allergens text[] not null,
  price int not null,
  prep_minutes int not null,
  rating real
);
create table if not exists cart_items (
  user_id int not null references users(id),
  dish_id text not null references dishes(id),
  qty int not null check (qty > 0),
  primary key (user_id, dish_id)
);
create table if not exists previews (
  id uuid primary key default gen_random_uuid(),
  user_id int not null references users(id),
  cart jsonb not null,
  total int not null,
  expires_at timestamptz not null,
  used boolean not null default false
);
create table if not exists orders (
  id serial primary key,
  user_id int not null references users(id),
  items jsonb not null,
  total int not null,
  eta_minutes int not null,
  cancelled boolean not null default false,
  placed_at timestamptz not null default now()
);
