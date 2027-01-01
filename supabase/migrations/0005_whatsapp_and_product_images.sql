-- Zion Trading Company CRM — WhatsApp number, product photos, shared PDF links
-- Run this after 0004_bill_stock_integrity.sql, BEFORE deploying the matching app version.

alter table customers add column if not exists whatsapp text not null default '';
alter table products add column if not exists image_url text;

-- Product photos: anyone with the address can view one, only signed-in users can change them.
-- Shared PDFs: private. Customers open them through a signed link that expires.
insert into storage.buckets (id, name, public)
values
  ('products', 'products', true),
  ('documents', 'documents', false)
on conflict (id) do nothing;

drop policy if exists "Authenticated manage product photos" on storage.objects;
create policy "Authenticated manage product photos" on storage.objects for all to authenticated
  using (bucket_id = 'products') with check (bucket_id = 'products');

drop policy if exists "Authenticated manage shared documents" on storage.objects;
create policy "Authenticated manage shared documents" on storage.objects for all to authenticated
  using (bucket_id = 'documents') with check (bucket_id = 'documents');

notify pgrst, 'reload schema';
