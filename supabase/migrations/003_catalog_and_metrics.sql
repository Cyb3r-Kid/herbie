alter table reviews add column display_name text not null default 'HERBIE grower';
create index reviews_product_idx on reviews(product_id,approved);
create index payments_order_idx on payments(order_id);
create index articles_published_idx on articles(published,created_at desc);
-- Explicitly public, aggregate sales counts only. No customer or order identifiers are exposed.
create view public.product_popularity as select i.product_id, sum(i.quantity)::integer as sales_count from public.order_items i join public.orders o on o.id=i.order_id where o.payment_status='paid' and o.status<>'cancelled' group by i.product_id;
grant select on public.product_popularity to anon,authenticated;
create function public.dashboard_stats() returns jsonb language plpgsql stable security invoker set search_path=public,pg_temp as $$ begin
 if not is_admin() then raise exception 'Forbidden'; end if;
 return jsonb_build_object('orders',(select count(*) from orders),'customers',(select count(*) from profiles),'products',(select count(*) from products),'revenue',(select coalesce(sum(amount),0) from payments where status='captured'));
end; $$;
revoke all on function public.dashboard_stats() from public,anon;
grant execute on function public.dashboard_stats() to authenticated;
