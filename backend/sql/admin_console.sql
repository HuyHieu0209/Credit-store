-- Run once in Supabase SQL Editor to persist admin package metadata and ledger reasons.
alter table public.credit_packages
  add column if not exists features jsonb not null default '[]'::jsonb,
  add column if not exists is_popular boolean not null default false,
  add column if not exists sort_order integer;

alter table public.credit_transactions
  add column if not exists description text;

create or replace function public.admin_adjust_credits(
  p_user_id uuid,
  p_delta bigint,
  p_description text
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  current_balance bigint;
  updated_profile public.profiles;
begin
  if p_delta = 0 or p_description is null or length(trim(p_description)) = 0 then
    raise exception 'Số credit hoặc lý do điều chỉnh không hợp lệ.';
  end if;

  select credit_balance into current_balance
  from public.profiles where id = p_user_id for update;

  if not found then
    raise exception 'Không tìm thấy hồ sơ người dùng.';
  end if;
  if current_balance + p_delta < 0 then
    raise exception 'Số dư không đủ để trừ credit.';
  end if;

  update public.profiles
  set credit_balance = current_balance + p_delta
  where id = p_user_id
  returning * into updated_profile;

  insert into public.credit_transactions (user_id, credits_delta, description, created_at)
  values (p_user_id, p_delta, trim(p_description), now());

  return updated_profile;
end;
$$;

revoke all on function public.admin_adjust_credits(uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.admin_adjust_credits(uuid, bigint, text) to service_role;

create or replace function public.admin_approve_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target_order public.orders;
  current_balance bigint;
  updated_profile public.profiles;
  paid_time timestamptz := now();
begin
  select * into target_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Không tìm thấy đơn hàng.'; end if;
  if target_order.status = 'paid' then
    select * into updated_profile from public.profiles where id = target_order.user_id;
    return jsonb_build_object('order', to_jsonb(target_order), 'newBalance', updated_profile.credit_balance, 'alreadyPaid', true);
  end if;
  if target_order.status <> 'pending' then raise exception 'Đơn không còn chờ thanh toán.'; end if;

  select credit_balance into current_balance from public.profiles where id = target_order.user_id for update;
  if not found then raise exception 'Không tìm thấy hồ sơ người dùng.'; end if;
  update public.profiles set credit_balance = current_balance + target_order.credits_granted
    where id = target_order.user_id returning * into updated_profile;
  update public.orders set status = 'paid', paid_at = paid_time where id = target_order.id returning * into target_order;
  insert into public.credit_transactions (user_id, order_id, credits_delta, description, created_at)
    values (target_order.user_id, target_order.id, target_order.credits_granted,
      'Duyệt thu SePay cho đơn ' || target_order.order_code, paid_time);
  return jsonb_build_object('order', to_jsonb(target_order), 'newBalance', updated_profile.credit_balance, 'alreadyPaid', false);
end;
$$;

revoke all on function public.admin_approve_order(uuid) from public, anon, authenticated;
grant execute on function public.admin_approve_order(uuid) to service_role;
