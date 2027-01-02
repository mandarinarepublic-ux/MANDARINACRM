-- Stickers de la tienda en la Zebra (Rodrigo, 1-ene-2027): qué números ya se imprimieron.
-- El número sigue siendo un entero; la T y los ceros solo se muestran (T-0001).
set lock_timeout = '3s';

create table if not exists crm.sticker_tiras (
  id bigint generated always as identity primary key,
  clave text unique check (clave ~ '^[a-z0-9]{20}$'),   -- reintentar no gasta otros números
  desde int not null check (desde >= 1),
  hasta int not null check (hasta <= 999999),
  reimpresa boolean not null default false,
  quien text,
  en timestamptz not null default now(),
  check (hasta >= desde)
);
alter table crm.sticker_tiras enable row level security;
revoke all on crm.sticker_tiras from public, anon, authenticated;
grant all on crm.sticker_tiras to service_role;

-- Aparta la siguiente tira, todo o nada: dos personas a la vez reciben números distintos.
-- Sigue desde lo último impreso y salta los números que alguna prenda ya tenga.
create or replace function crm.reservar_stickers(p_clave text, p_cuantos int, p_quien text) returns jsonb
language plpgsql set search_path = '' as $$
declare t crm.sticker_tiras; v int; v_choca int;
begin
  if p_cuantos is null or p_cuantos not between 1 and 500 then raise exception 'Se imprimen de 1 a 500 stickers a la vez'; end if;
  if coalesce(p_clave, '') !~ '^[a-z0-9]{20}$' then raise exception 'Falta la clave de la impresión'; end if;
  perform pg_advisory_xact_lock(hashtext('crm.sucursal_unidades'));   -- el mismo turno que registrar_prenda
  select * into t from crm.sticker_tiras where clave = p_clave;
  if not found then
    select coalesce(max(hasta), 0) + 1 into v from crm.sticker_tiras where not reimpresa;
    loop
      select max(numero) into v_choca from crm.sucursal_unidades where numero between v and v + p_cuantos - 1;
      exit when v_choca is null;
      v := v_choca + 1;
    end loop;
    if v + p_cuantos - 1 > 999999 then raise exception 'Se acabaron los números de sticker'; end if;
    insert into crm.sticker_tiras (clave, desde, hasta, quien) values (p_clave, v, v + p_cuantos - 1, p_quien) returning * into t;
  end if;
  return jsonb_build_object('desde', t.desde, 'hasta', t.hasta);
end $$;

-- Volver a sacar números que ya salieron. Solo lo anota: la numeración no se mueve.
create or replace function crm.reimprimir_stickers(p_desde int, p_hasta int, p_quien text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  if p_desde is null or p_hasta is null or p_desde < 1 or p_hasta < p_desde or p_hasta - p_desde >= 500 then
    raise exception 'Rango de stickers inválido';
  end if;
  if exists (select 1 from generate_series(p_desde, p_hasta) n
             where not exists (select 1 from crm.sticker_tiras t where not t.reimpresa and n between t.desde and t.hasta)) then
    raise exception 'En ese rango hay números que todavía no se han impreso';
  end if;
  insert into crm.sticker_tiras (desde, hasta, reimpresa, quien) values (p_desde, p_hasta, true, p_quien);
  return jsonb_build_object('desde', p_desde, 'hasta', p_hasta);
end $$;

-- La bitácora del pedido también dice T-0147.
create or replace function crm.sucursal_unidad_cambio() returns trigger
language plpgsql set search_path = '' as $$
declare v_de text := case when tg_op = 'UPDATE' then old.estado end;
begin
  if tg_op = 'UPDATE' and old.numero = new.numero and old.estado = new.estado then return null; end if;
  if v_de = 'BAJA' or (v_de = 'VENDIDA' and new.estado not in ('VENDIDA', 'DISPONIBLE')) then
    raise exception 'El sticker % no puede pasar de % a %', new.numero, v_de, new.estado;
  end if;
  insert into crm.sucursal_movimientos (numero, de, a, pedido_id, venta_id, motivo, quien)
  values (new.numero, v_de, new.estado, coalesce(new.pedido_id, case when tg_op = 'UPDATE' then old.pedido_id end),
          coalesce(new.venta_id, case when tg_op = 'UPDATE' then old.venta_id end), new.motivo, new.cambiada_por);
  if new.estado = 'VENDIDA' and new.pedido_id is not null then
    insert into crm.logs_pedidos (pedido_id, usuario, campo, valor_antes, valor_despues)
    select new.pedido_id, coalesce(new.cambiada_por, ''), 'STICKER', '', 'T-' || lpad(new.numero::text, greatest(4, length(new.numero::text)), '0') || ' · ' || s.nombre
      from crm.sucursal s where s.id = new.sucursal_id;
  elsif v_de = 'VENDIDA' and old.pedido_id is not null then
    insert into crm.logs_pedidos (pedido_id, usuario, campo, valor_antes, valor_despues)
    values (old.pedido_id, coalesce(new.cambiada_por, ''), 'STICKER', 'T-' || lpad(new.numero::text, greatest(4, length(new.numero::text)), '0'), 'vuelve a la tienda');
  end if;
  return null;
end $$;

revoke all on function crm.reservar_stickers(text, int, text), crm.reimprimir_stickers(int, int, text), crm.sucursal_unidad_cambio() from public, anon, authenticated;
grant execute on function crm.reservar_stickers(text, int, text), crm.reimprimir_stickers(int, int, text), crm.sucursal_unidad_cambio() to service_role;
