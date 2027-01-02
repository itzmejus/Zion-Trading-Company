-- Zion Trading Company CRM — public product brochure
-- Run this after 0005_whatsapp_and_product_images.sql, BEFORE deploying the matching app version.

alter table company_profile add column if not exists brochure_enabled boolean not null default false;
alter table products add column if not exists in_brochure boolean not null default true;

-- The only thing signed-out visitors can read. It returns just the fields below:
-- never landing cost, supplier, stock, or products hidden from the brochure.
-- Returns null while the brochure is switched off.
create or replace function get_brochure()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'company_name', c.company_name,
    'phone', c.phone,
    'products', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'name', p.name,
          'unit', p.unit,
          'price', p.selling_cost,
          'image_url', p.image_url
        ) order by lower(p.name), p.id
      )
      from products p
      where p.in_brochure
    ), '[]'::jsonb)
  )
  from company_profile c
  where c.brochure_enabled
  limit 1
$$;

revoke all on function get_brochure() from public;
grant execute on function get_brochure() to anon, authenticated;

notify pgrst, 'reload schema';
