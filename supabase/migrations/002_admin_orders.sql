create function public.admin_order_update(p_order_id uuid,p_actor uuid,p_status text,p_tracking_number text,p_tracking_url text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare o orders%rowtype; i order_items%rowtype;
begin
 if not exists(select 1 from admin_roles where user_id=p_actor) then raise exception 'Forbidden'; end if;
 select * into o from orders where id=p_order_id for update;
 if not found then raise exception 'Order not found'; end if;
 if p_status<>o.status then
  if p_status='cancelled' then
   if o.status not in ('reserved','confirmed','processing') then raise exception 'Dispatched orders cannot be cancelled here'; end if;
   if o.payment_status<>'paid' and (o.razorpay_order_id is not null or o.payment_setup_status<>'idle') then raise exception 'Reconcile the pending provider order before cancellation'; end if;
   if not o.reservation_released then
    for i in select * from order_items where order_id=o.id order by product_id loop
     update products set stock=stock+i.quantity where id=i.product_id;
     insert into inventory_events(product_id,delta,reason,order_id,actor_id) values(i.product_id,i.quantity,'cancelled order release',o.id,p_actor);
    end loop;
   end if;
   update orders set status='cancelled',reservation_released=true,payment_status=case when o.payment_status='paid' then 'refund_required' else o.payment_status end where id=o.id;
  elsif o.payment_status='paid' and ((o.status='confirmed' and p_status='processing') or (o.status='processing' and p_status='shipped') or (o.status='shipped' and p_status='out_for_delivery') or (o.status='out_for_delivery' and p_status='delivered')) then
   update orders set status=p_status where id=o.id;
  else raise exception 'Invalid order status transition'; end if;
 end if;
 update orders set tracking_number=nullif(p_tracking_number,''),tracking_url=nullif(p_tracking_url,'') where id=o.id;
end; $$;
revoke all on function public.admin_order_update(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.admin_order_update(uuid,uuid,text,text,text) to service_role;

-- A conservative housekeeping job: only release reservations where payment creation never began.
-- Provider-linked orders require reconciliation, because a late capture can still arrive.
create function public.release_unstarted_reservations() returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare o orders%rowtype; i order_items%rowtype; n integer:=0;
begin
 for o in select * from orders where status='reserved' and payment_setup_status='idle' and razorpay_order_id is null and not reservation_released and created_at<now()-interval '30 minutes' for update skip locked loop
  for i in select * from order_items where order_id=o.id order by product_id loop
   update products set stock=stock+i.quantity where id=i.product_id;
   insert into inventory_events(product_id,delta,reason,order_id) values(i.product_id,i.quantity,'expired unstarted reservation',o.id);
  end loop;
  update orders set status='cancelled',reservation_released=true where id=o.id; n:=n+1;
 end loop;
 delete from rate_limits where window_start<now()-interval '2 days';
 return n;
end; $$;
revoke all on function public.release_unstarted_reservations() from public,anon,authenticated;
grant execute on function public.release_unstarted_reservations() to service_role;
