-- Zion Trading Company CRM — keep stock and bills in step
-- Run this after 0003_add_customer_contact_person.sql, and BEFORE deploying the
-- app version that uses it (bills are saved through these functions).
--
-- A bill and its stock change now happen together or not at all. A bill cannot
-- use more than is in stock, or list the same product twice.

alter table products
  add constraint products_stock_not_negative check (stock_qty >= 0);

create or replace function create_invoice(
  p_invoice jsonb,
  p_items jsonb,
  p_prefix text,
  p_financial_year text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_invoice_id uuid;
  v_number integer;
  v_name text;
  v_unit text;
  v_stock numeric;
begin
  select min(i.item_name) into v_name
  from jsonb_to_recordset(p_items) as i(product_id uuid, item_name text)
  where i.product_id is not null
  group by i.product_id
  having count(*) > 1
  limit 1;
  if found then
    raise exception '"%" is on this bill more than once. Use one line and change its quantity.', v_name;
  end if;

  -- Lock the products (always in the same order) so that two bills saved at
  -- the same moment cannot both take the last of the stock.
  perform 1
  from products p
  where p.id in (select i.product_id from jsonb_to_recordset(p_items) as i(product_id uuid))
  order by p.id
  for update;

  select i.item_name into v_name
  from jsonb_to_recordset(p_items) as i(product_id uuid, item_name text)
  where i.product_id is not null
    and not exists (select 1 from products p where p.id = i.product_id)
  limit 1;
  if found then
    raise exception '"%" is no longer in your stock list. Remove it and pick the item again.', v_name;
  end if;

  select p.name, p.unit, p.stock_qty into v_name, v_unit, v_stock
  from jsonb_to_recordset(p_items) as i(product_id uuid, qty numeric)
  join products p on p.id = i.product_id
  where i.qty > p.stock_qty
  limit 1;
  if found then
    raise exception 'Only % % of "%" in stock.', trim_scale(v_stock), v_unit, v_name;
  end if;

  v_number := next_document_number('invoice-' || p_financial_year);

  insert into invoices (
    invoice_number, invoice_date, bill_type, customer_id, notes,
    subtotal, discount_total, cgst_total, sgst_total, igst_total, grand_total
  )
  select
    p_prefix || '/' || p_financial_year || '/' ||
      lpad(v_number::text, greatest(4, length(v_number::text)), '0'),
    d.invoice_date, d.bill_type, d.customer_id, coalesce(d.notes, ''),
    d.subtotal, d.discount_total, d.cgst_total, d.sgst_total, d.igst_total, d.grand_total
  from jsonb_to_record(p_invoice) as d(
    invoice_date date, bill_type bill_type, customer_id uuid, notes text,
    subtotal numeric, discount_total numeric, cgst_total numeric,
    sgst_total numeric, igst_total numeric, grand_total numeric
  )
  returning id into v_invoice_id;

  insert into invoice_items (
    invoice_id, product_id, item_name, hsn_code, qty, rate, discount_percent,
    sgst_percent, cgst_percent, cgst_amount, sgst_amount, igst_amount,
    gross_amount, total_amount, sort_order
  )
  select
    v_invoice_id, i.product_id, i.item_name, coalesce(i.hsn_code, ''), i.qty, i.rate,
    i.discount_percent, i.sgst_percent, i.cgst_percent, i.cgst_amount, i.sgst_amount,
    i.igst_amount, i.gross_amount, i.total_amount, i.sort_order
  from jsonb_to_recordset(p_items) as i(
    product_id uuid, item_name text, hsn_code text, qty numeric, rate numeric,
    discount_percent numeric, sgst_percent numeric, cgst_percent numeric,
    cgst_amount numeric, sgst_amount numeric, igst_amount numeric,
    gross_amount numeric, total_amount numeric, sort_order integer
  );

  update products p
  set stock_qty = p.stock_qty - i.qty
  from jsonb_to_recordset(p_items) as i(product_id uuid, qty numeric)
  where p.id = i.product_id;

  return v_invoice_id;
end;
$$;

-- Deletes a bill and returns its items to stock.
create or replace function delete_invoice(p_invoice_id uuid)
returns void
language plpgsql
set search_path = public
as $$
begin
  perform 1 from invoices where id = p_invoice_id for update;
  if not found then
    raise exception 'This bill has already been deleted.';
  end if;

  -- Older bills may list a product on several lines, so add the lines up first.
  update products p
  set stock_qty = p.stock_qty + i.qty
  from (
    select product_id, sum(qty) as qty
    from invoice_items
    where invoice_id = p_invoice_id and product_id is not null
    group by product_id
  ) i
  where p.id = i.product_id;

  delete from invoices where id = p_invoice_id;
end;
$$;

revoke execute on function create_invoice(jsonb, jsonb, text, text) from public, anon;
revoke execute on function delete_invoice(uuid) from public, anon;
grant execute on function create_invoice(jsonb, jsonb, text, text) to authenticated;
grant execute on function delete_invoice(uuid) to authenticated;

notify pgrst, 'reload schema';
