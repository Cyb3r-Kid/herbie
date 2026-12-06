-- HERBIE Store. Run on a new Supabase project using the SQL editor or CLI.
create extension if not exists pgcrypto;
create table public.profiles (id uuid primary key references auth.users on delete cascade, full_name text not null default '', phone text not null default '', created_at timestamptz not null default now());
create table public.admin_roles (user_id uuid primary key references auth.users on delete cascade, created_at timestamptz not null default now());
create function public.is_admin() returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from admin_roles where user_id=auth.uid()); $$;
create table public.categories(id text primary key, slug text not null unique, name text not null, description text not null default '', image text not null, visible boolean not null default true, position integer not null default 0, created_at timestamptz not null default now());
create table public.products(id text primary key, slug text not null unique, category_id text not null references public.categories, name text not null, description text not null, price integer not null check(price>0), compare_at_price integer check(compare_at_price is null or compare_at_price>price), stock integer not null default 0 check(stock>=0), image text not null, images text[] not null default '{}', highlights text[] not null default '{}', included text[] not null default '{}', instructions text[] not null default '{}', timeline text not null default '', difficulty text not null default 'Beginner friendly', featured boolean not null default false, visible boolean not null default true, activation_type text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index products_category_idx on public.products(category_id,visible);
create index products_search_idx on public.products using gin(to_tsvector('english',name || ' ' || description));
create table public.product_images(id uuid primary key default gen_random_uuid(), product_id text not null references products on delete cascade, url text not null, alt text not null, position integer not null default 0);
create table public.articles(id text primary key, slug text not null unique, title text not null, excerpt text not null, image text not null, body text not null, published boolean not null default false, created_at timestamptz not null default now());
create table public.site_content(key text primary key, value text not null, updated_at timestamptz not null default now());
create table public.addresses(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, name text not null, email text not null, phone text not null check(phone ~ '^[6-9][0-9]{9}$'), line1 text not null, line2 text not null default '', city text not null, state text not null, pincode text not null check(pincode ~ '^[1-9][0-9]{5}$'), created_at timestamptz not null default now());
create index addresses_user_idx on addresses(user_id);
create table public.wishlists(id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users on delete cascade, created_at timestamptz not null default now());
create table public.wishlist_items(wishlist_id uuid not null references wishlists on delete cascade, product_id text not null references products on delete cascade, created_at timestamptz not null default now(), primary key(wishlist_id, product_id));
create table public.orders(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users, idempotency_key uuid not null, status text not null default 'reserved' check(status in ('reserved','confirmed','processing','shipped','out_for_delivery','delivered','cancelled')), payment_status text not null default 'pending' check(payment_status in ('pending','paid','failed','refund_required','refunded')), payment_setup_status text not null default 'idle' check(payment_setup_status in ('idle','creating','ready','reconcile')), subtotal integer not null check(subtotal>=0), shipping integer not null check(shipping>=0), total integer not null check(total=subtotal+shipping), currency text not null default 'INR' check(currency='INR'), address jsonb not null, razorpay_order_id text unique, razorpay_payment_id text unique, tracking_number text, tracking_url text, reservation_released boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(user_id,idempotency_key));
create index orders_user_idx on orders(user_id,created_at desc);
create index orders_status_idx on orders(status,payment_status);
create table public.order_items(id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade, product_id text not null references products, name text not null, image text not null, price integer not null check(price>0), quantity integer not null check(quantity between 1 and 20), unique(order_id,product_id));
create index order_items_order_idx on order_items(order_id);
create table public.payments(id uuid primary key default gen_random_uuid(), order_id uuid not null references orders, provider_payment_id text not null unique, provider_order_id text not null, amount integer not null, currency text not null, status text not null, created_at timestamptz not null default now());
create table public.inventory_events(id uuid primary key default gen_random_uuid(), product_id text not null references products, delta integer not null, reason text not null, order_id uuid references orders, actor_id uuid references auth.users, created_at timestamptz not null default now());
create table public.reviews(id uuid primary key default gen_random_uuid(), product_id text not null references products, user_id uuid not null references auth.users, order_item_id uuid not null unique references order_items, rating integer not null check(rating between 1 and 5), body text not null, approved boolean not null default false, created_at timestamptz not null default now());
create table public.newsletter_subscribers(id uuid primary key default gen_random_uuid(), email text not null unique, consent_version text not null default '2026-12', created_at timestamptz not null default now());
create table public.rate_limits(key text primary key, hits integer not null default 0, window_start timestamptz not null default now());

create function public.new_customer() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$ begin insert into profiles(id,full_name) values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),100)); insert into wishlists(user_id) values(new.id); return new; end; $$;
create trigger on_customer_created after insert on auth.users for each row execute function public.new_customer();
create function public.touch_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
create trigger product_updated before update on products for each row execute function touch_updated_at();
create trigger order_updated before update on orders for each row execute function touch_updated_at();

alter table profiles enable row level security;
alter table admin_roles enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table product_images enable row level security;
alter table articles enable row level security;
alter table site_content enable row level security;
alter table addresses enable row level security;
alter table wishlists enable row level security;
alter table wishlist_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
alter table inventory_events enable row level security;
alter table reviews enable row level security;
alter table newsletter_subscribers enable row level security;
alter table rate_limits enable row level security;

create policy profiles_read on profiles for select to authenticated using(id=auth.uid() or is_admin());
create policy profiles_update on profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy admin_self_read on admin_roles for select to authenticated using(user_id=auth.uid());
-- No client insert/update/delete policy on admin_roles: only a privileged operator can assign admins.
create policy categories_read on categories for select using(visible or is_admin());
create policy categories_admin on categories for all to authenticated using(is_admin()) with check(is_admin());
create policy products_read on products for select using(visible or is_admin());
create policy products_admin on products for all to authenticated using(is_admin()) with check(is_admin());
create policy images_read on product_images for select using(exists(select 1 from products p where p.id=product_id and (p.visible or is_admin())));
create policy images_admin on product_images for all to authenticated using(is_admin()) with check(is_admin());
create policy articles_read on articles for select using(published or is_admin());
create policy articles_admin on articles for all to authenticated using(is_admin()) with check(is_admin());
create policy content_read on site_content for select using(true);
create policy content_admin on site_content for all to authenticated using(is_admin()) with check(is_admin());
create policy addresses_own on addresses for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy wishlist_own on wishlists for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy wishlist_items_own on wishlist_items for all to authenticated using(exists(select 1 from wishlists w where w.id=wishlist_id and w.user_id=auth.uid())) with check(exists(select 1 from wishlists w where w.id=wishlist_id and w.user_id=auth.uid()));
create policy orders_read on orders for select to authenticated using(user_id=auth.uid() or is_admin());
create policy items_read on order_items for select to authenticated using(exists(select 1 from orders o where o.id=order_id and (o.user_id=auth.uid() or is_admin())));
create policy payments_admin on payments for select to authenticated using(is_admin());
create policy inventory_admin on inventory_events for select to authenticated using(is_admin());
create policy newsletter_admin on newsletter_subscribers for select to authenticated using(is_admin());
create policy reviews_read on reviews for select using(approved or user_id=auth.uid() or is_admin());
-- Review submission goes through a future verified-purchase server endpoint; no public writes.

create function public.check_rate_limit(p_key text,p_limit integer,p_seconds integer) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare r rate_limits%rowtype;
begin
 insert into rate_limits(key,hits) values(p_key,1) on conflict(key) do update set hits=case when rate_limits.window_start < now()-make_interval(secs=>p_seconds) then 1 else rate_limits.hits+1 end,window_start=case when rate_limits.window_start < now()-make_interval(secs=>p_seconds) then now() else rate_limits.window_start end returning * into r;
 return r.hits<=p_limit;
end; $$;

create function public.create_checkout(p_user_id uuid,p_key uuid,p_items jsonb,p_address jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare o orders%rowtype; item jsonb; p products%rowtype; sub integer:=0; ship integer; n integer;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_user_id::text||p_key::text,0));
 select * into o from orders where user_id=p_user_id and idempotency_key=p_key;
 if found then return to_jsonb(o); end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Invalid cart'; end if;
 if (select count(*) from jsonb_array_elements(p_items)) <> (select count(distinct x->>'productId') from jsonb_array_elements(p_items) x) then raise exception 'Duplicate items'; end if;
 -- Consistent lock ordering prevents deadlocks for overlapping carts.
 for item in select value from jsonb_array_elements(p_items) order by value->>'productId' loop
  n:=(item->>'quantity')::integer;
  if n not between 1 and 20 then raise exception 'Invalid quantity'; end if;
  select * into p from products where id=item->>'productId' and visible for update;
  if not found then raise exception 'An item is no longer available'; end if;
  if p.stock<n then raise exception 'Insufficient stock for %',p.name; end if;
  sub:=sub+p.price*n;
 end loop;
 ship:=case when sub>=149900 then 0 else 7900 end;
 insert into orders(user_id,idempotency_key,subtotal,shipping,total,address) values(p_user_id,p_key,sub,ship,sub+ship,p_address) returning * into o;
 for item in select value from jsonb_array_elements(p_items) order by value->>'productId' loop
  select * into p from products where id=item->>'productId'; n:=(item->>'quantity')::integer;
  insert into order_items(order_id,product_id,name,image,price,quantity) values(o.id,p.id,p.name,p.image,p.price,n);
  update products set stock=stock-n where id=p.id;
  insert into inventory_events(product_id,delta,reason,order_id) values(p.id,-n,'checkout reservation',o.id);
 end loop;
 return to_jsonb(o);
end; $$;

create function public.confirm_payment(p_order_id uuid,p_provider_order text,p_payment_id text,p_amount integer,p_currency text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o orders%rowtype;
begin
 select * into o from orders where id=p_order_id for update;
 if not found or o.razorpay_order_id is distinct from p_provider_order or o.total<>p_amount or p_currency<>'INR' then raise exception 'Payment does not match order'; end if;
 if o.razorpay_payment_id is not null and o.payment_status in ('paid','refund_required','refunded') then if o.razorpay_payment_id<>p_payment_id then raise exception 'Payment already assigned'; end if; return; end if;
 if o.reservation_released or o.status='cancelled' then raise exception 'Cancelled order requires manual refund review'; end if;
 insert into payments(order_id,provider_payment_id,provider_order_id,amount,currency,status) values(o.id,p_payment_id,p_provider_order,p_amount,p_currency,'captured') on conflict(provider_payment_id) do update set status='captured' where payments.order_id=excluded.order_id and payments.provider_order_id=excluded.provider_order_id and payments.amount=excluded.amount and payments.currency=excluded.currency;
 if not found then raise exception 'Payment already assigned to a different order'; end if;
 update orders set payment_status='paid',status='confirmed',razorpay_payment_id=p_payment_id where id=o.id;
end; $$;

create function public.admin_product_save(p_data jsonb,p_actor uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare old_stock integer; existing products%rowtype; new_stock integer:=(p_data->>'stock')::integer;
begin
 if not exists(select 1 from admin_roles where user_id=p_actor) then raise exception 'Forbidden'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_data->>'id',0));
 select * into existing from products where id=p_data->>'id' for update;
 if found and (p_data->>'expected_updated_at' is null or existing.updated_at<>(p_data->>'expected_updated_at')::timestamptz) then raise exception 'This product changed. Refresh before saving so stock stays accurate.'; end if;
 old_stock:=existing.stock;
 insert into products(id,slug,category_id,name,description,price,compare_at_price,stock,image,images,highlights,included,instructions,timeline,difficulty,featured,visible,activation_type)
 values(p_data->>'id',p_data->>'slug',p_data->>'category_id',p_data->>'name',p_data->>'description',(p_data->>'price')::integer,(p_data->>'compare_at_price')::integer,new_stock,p_data->>'image',array(select jsonb_array_elements_text(p_data->'images')),array(select jsonb_array_elements_text(p_data->'highlights')),array(select jsonb_array_elements_text(p_data->'included')),array(select jsonb_array_elements_text(p_data->'instructions')),p_data->>'timeline',p_data->>'difficulty',(p_data->>'featured')::boolean,(p_data->>'visible')::boolean,p_data->>'activation_type')
 on conflict(id) do update set slug=excluded.slug,category_id=excluded.category_id,name=excluded.name,description=excluded.description,price=excluded.price,compare_at_price=excluded.compare_at_price,stock=excluded.stock,image=excluded.image,images=excluded.images,highlights=excluded.highlights,included=excluded.included,instructions=excluded.instructions,timeline=excluded.timeline,difficulty=excluded.difficulty,featured=excluded.featured,visible=excluded.visible,activation_type=excluded.activation_type;
 if new_stock<>coalesce(old_stock,0) then insert into inventory_events(product_id,delta,reason,actor_id) values(p_data->>'id',new_stock-coalesce(old_stock,0),'admin stock adjustment',p_actor); end if;
end; $$;

-- All business transactions are callable by the server service role only.
revoke all on function public.create_checkout(uuid,uuid,jsonb,jsonb) from public,anon,authenticated;
revoke all on function public.confirm_payment(uuid,text,text,integer,text) from public,anon,authenticated;
revoke all on function public.check_rate_limit(text,integer,integer) from public,anon,authenticated;
revoke all on function public.admin_product_save(jsonb,uuid) from public,anon,authenticated;
grant execute on function public.create_checkout(uuid,uuid,jsonb,jsonb) to service_role;
grant execute on function public.confirm_payment(uuid,text,text,integer,text) to service_role;
grant execute on function public.check_rate_limit(text,integer,integer) to service_role;
grant execute on function public.admin_product_save(jsonb,uuid) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy product_storage_public on storage.objects for select using(bucket_id='product-images');
create policy product_storage_admin on storage.objects for insert to authenticated with check(bucket_id='product-images' and public.is_admin());
create policy product_storage_admin_update on storage.objects for update to authenticated using(bucket_id='product-images' and public.is_admin()) with check(bucket_id='product-images' and public.is_admin());
create policy product_storage_admin_delete on storage.objects for delete to authenticated using(bucket_id='product-images' and public.is_admin());
