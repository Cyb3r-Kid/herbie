create table public.refunds(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references orders,
 provider_refund_id text not null unique,
 provider_payment_id text not null references payments(provider_payment_id),
 amount integer not null check(amount>0),
 currency text not null check(currency='INR'),
 status text not null check(status in ('pending','processed','failed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index refunds_order_idx on refunds(order_id,status);
alter table refunds enable row level security;
create policy refunds_admin on refunds for select to authenticated using(is_admin());
revoke all on refunds from anon,authenticated;
grant select on refunds to authenticated;
grant all on refunds to service_role;

create function public.record_refund(p_order_id uuid,p_refund_id text,p_payment_id text,p_amount integer,p_currency text,p_status text) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare o orders%rowtype; processed bigint; existing refunds%rowtype;
begin
 select * into o from orders where id=p_order_id for update;
 if not found or o.razorpay_payment_id is distinct from p_payment_id or p_currency<>'INR' or p_amount<=0 or p_amount>o.total or p_status not in ('pending','processed','failed') then raise exception 'Refund does not match payment'; end if;
 if not exists(select 1 from payments where order_id=o.id and provider_payment_id=p_payment_id and amount=o.total and status='captured') then raise exception 'Captured payment is missing'; end if;
 select * into existing from refunds where provider_refund_id=p_refund_id;
 if found and (existing.order_id<>o.id or existing.amount<>p_amount or existing.provider_payment_id<>p_payment_id) then raise exception 'Refund reference already assigned'; end if;
 insert into refunds(order_id,provider_refund_id,provider_payment_id,amount,currency,status) values(o.id,p_refund_id,p_payment_id,p_amount,p_currency,p_status)
 on conflict(provider_refund_id) do update set status=case when refunds.status='processed' then refunds.status else excluded.status end,updated_at=now() where refunds.order_id=excluded.order_id and refunds.provider_payment_id=excluded.provider_payment_id and refunds.amount=excluded.amount;
 if not found then raise exception 'Refund reference already assigned'; end if;
 select coalesce(sum(amount),0) into processed from refunds where order_id=o.id and status='processed';
 if processed>o.total then raise exception 'Refund amount exceeds captured amount'; end if;
 if processed=o.total then update orders set payment_status='refunded' where id=o.id;
 elsif processed>0 then update orders set payment_status='refund_required' where id=o.id; end if;
 return jsonb_build_object('processed',processed,'total',o.total,'complete',processed=o.total);
end; $$;
revoke all on function public.record_refund(uuid,text,text,integer,text,text) from public,anon,authenticated;
grant execute on function public.record_refund(uuid,text,text,integer,text,text) to service_role;
