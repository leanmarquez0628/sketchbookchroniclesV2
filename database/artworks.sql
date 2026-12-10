-- Original pieces and art prints (already applied to your Supabase project; kept here so the schema stays in the repo).
-- Re-running is safe.
create table if not exists public.artworks (
  code text primary key check (code ~ '^[A-Z0-9][A-Z0-9-]{1,19}$'),
  name text not null check (char_length(name) between 1 and 120),
  kind text not null check (kind in ('original','print')),
  category text check (category in ('portrait','painting','ink','anime','graphic','other')),
  medium text check (char_length(medium) <= 120),
  size_label text check (char_length(size_label) <= 60),
  image_url text not null check (image_url ~ '^(https://|assets/)'),
  price numeric check (price is null or (price > 0 and price <= 1000000)),
  print_a5 numeric check (print_a5 is null or (print_a5 > 0 and print_a5 <= 1000000)),
  print_a4 numeric check (print_a4 is null or (print_a4 > 0 and print_a4 <= 1000000)),
  print_a3 numeric check (print_a3 is null or (print_a3 > 0 and print_a3 <= 1000000)),
  print_a2 numeric check (print_a2 is null or (print_a2 > 0 and print_a2 <= 1000000)),
  active boolean not null default true,
  sold boolean not null default false,
  created_at timestamptz not null default now(),
  constraint artworks_priced check (
    (kind = 'original' and price is not null)
    or (kind = 'print' and coalesce(print_a5, print_a4, print_a3, print_a2) is not null))
);
-- Order codes: <CODE>-OR (original) and <CODE>-AP-A5|A4|A3|A2 (art print). orders_guard prices them from this table,
-- rejects sold originals, and marks an original Sold automatically when its order status becomes paid.

-- HOW TO ADD A PIECE (Supabase > Table Editor > artworks > Insert row, or run this):
-- insert into public.artworks (code, name, kind, category, medium, size_label, image_url, price)
--   values ('ORIG-001', 'Quiet Afternoon', 'original', 'painting', 'Acrylic on canvas', '16 x 20 in', 'https://YOUR-PROJECT.supabase.co/storage/v1/object/public/artworks/orig-001.jpg', 8500);
-- insert into public.artworks (code, name, kind, category, medium, image_url, print_a5, print_a4, print_a3, print_a2)
--   values ('PRINT-001', 'Two Faces', 'print', 'portrait', 'Graphite on paper', 'https://YOUR-PROJECT.supabase.co/storage/v1/object/public/artworks/print-001.jpg', 450, 650, 900, 1500);
-- To mark an original Sold by hand:  update public.artworks set sold = true where code = 'ORIG-001';
