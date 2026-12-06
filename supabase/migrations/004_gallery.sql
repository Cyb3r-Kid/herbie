-- product_images is the normalized gallery; products.images is its convenient catalogue input.
create function public.sync_product_gallery() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 delete from product_images where product_id=new.id;
 insert into product_images(product_id,url,alt,position)
 select new.id,url,new.name,(row_number() over(order by first_position)-1)::integer from (select url,min(position) first_position from unnest(array_prepend(new.image,new.images)) with ordinality as images(url,position) where url<>'' group by url) ordered_images;
 return new;
end; $$;
create trigger sync_gallery after insert or update of image,images,name on public.products for each row execute function public.sync_product_gallery();
-- Backfill installations that already have a catalogue.
update public.products set images=images;

-- Explicit API privileges in addition to RLS; never rely on project default grants.
grant usage on schema public to anon,authenticated,service_role;
revoke all on all tables in schema public from anon,authenticated;
grant select on categories,products,product_images,articles,site_content,reviews,product_popularity to anon,authenticated;
grant insert,update,delete on categories,products,product_images,articles,site_content to authenticated;
grant select on profiles,admin_roles,orders,order_items,payments,inventory_events,newsletter_subscribers to authenticated;
grant update(full_name,phone) on profiles to authenticated;
grant select,insert,update,delete on addresses,wishlists,wishlist_items to authenticated;
grant all on all tables in schema public to service_role;
