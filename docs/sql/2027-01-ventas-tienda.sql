-- Mandi vende en la tienda, tarea 5: la venta de la tablet y su confirmación ÚNICA.
-- Montos en CENTAVOS en ventas_tienda; numeric en pedidos y pagos, como siempre.
set lock_timeout = '3s';

create table if not exists crm.ventas_tienda (
  id text primary key check (id ~ '^[a-z0-9]{20}$'),   -- lo genera la tablet: repetirlo no crea otra venta
  creada_en timestamptz not null default now(),
  actualizada_en timestamptz not null default now(),
  estado text not null default 'ESPERA_PAGO' check (estado in ('ESPERA_PAGO','PAGADA','CARRITO','RETOMADA','CERRADA')),
  forma text not null check (forma in ('EFECTIVO','TRANSFERENCIA','DEUNA','TARJETA')),
  modo_pago text not null check (modo_pago in ('TOTAL','ABONO')),
  compra jsonb not null,
  cliente jsonb not null,
  entrega jsonb not null,
  factura boolean not null default false,
  total_c int not null check (total_c > 0),
  esperado_c int not null check (esperado_c > 0 and esperado_c <= total_c),
  turno int,
  pedido_id text unique references crm.pedidos(pedido_id),
  pago_id uuid unique,
  link_id bigint,
  confirmada_en timestamptz,
  confirmada_por text,
  entregada_en timestamptz,
  entregada_por text,
  avisos jsonb not null default '{}'::jsonb,
  hoja_enviada_en timestamptz,
  carrito_desde timestamptz,
  carrito_avisado_en timestamptz,
  carrito_vence_en timestamptz,
  retomada_de text
);
create index if not exists ventas_tienda_estado_idx on crm.ventas_tienda (estado, creada_en desc);

-- Interruptores: apagan una parte sin desplegar. Todo nace apagado.
create table if not exists crm.tienda_ajustes (clave text primary key, valor boolean not null default false);
insert into crm.tienda_ajustes (clave) values
  ('venta'), ('transferencia'), ('efectivo'), ('deuna'), ('tarjeta'), ('carrito'), ('personalizado')
on conflict do nothing;

alter table crm.ventas_tienda enable row level security;
alter table crm.tienda_ajustes enable row level security;
revoke all on crm.ventas_tienda, crm.tienda_ajustes from public, anon, authenticated;
grant all on crm.ventas_tienda, crm.tienda_ajustes to service_role;

-- Las prendas que salen de Sucursal, como las pide crm.mover_stock.
create or replace function crm.lineas_sucursal(p_compra jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l->>'clave', 'cantidad', (l->>'cantidad')::int)), '[]'::jsonb)
  from jsonb_array_elements(p_compra->'lineas') l where l->>'origen' = 'SUCURSAL'
$$;

-- Crea la venta y aparta el stock en la misma operación. El mismo id dos veces
-- devuelve la que ya estaba, sin volver a apartar.
-- → {ok, repetida, venta} | {ok:false, faltan:[{id,hay}]}
create or replace function crm.crear_venta_tienda(p_venta jsonb, p_quien text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v crm.ventas_tienda;
  v_lineas jsonb := crm.lineas_sucursal(p_venta->'compra');
  v_stock jsonb;
  v_hoy timestamptz := date_trunc('day', now() at time zone 'America/Guayaquil') at time zone 'America/Guayaquil';
begin
  -- De a una: sin esto, dos ventas a la vez podrían llevarse el mismo turno.
  perform pg_advisory_xact_lock(hashtext('crm.ventas_tienda'));
  select * into v from crm.ventas_tienda where id = p_venta->>'id';
  if found then return jsonb_build_object('ok', true, 'repetida', true, 'venta', to_jsonb(v)); end if;

  if v_lineas <> '[]'::jsonb then
    v_stock := crm.mover_stock(v_lineas, 'vender', p_quien);
    if not (v_stock->>'ok')::boolean then
      return jsonb_build_object('ok', false, 'faltan', v_stock->'faltan');
    end if;
  end if;

  insert into crm.ventas_tienda (id, forma, modo_pago, compra, cliente, entrega, factura, total_c, esperado_c, retomada_de, turno)
  values (p_venta->>'id', p_venta->>'forma', p_venta->>'modo_pago', p_venta->'compra', p_venta->'cliente', p_venta->'entrega',
          coalesce((p_venta->>'factura')::boolean, false), (p_venta->>'total_c')::int, (p_venta->>'esperado_c')::int,
          p_venta->>'retomada_de',
          case when p_venta->>'forma' = 'EFECTIVO'
               then (select coalesce(max(turno), 0) + 1 from crm.ventas_tienda where creada_en >= v_hoy) end)
  returning * into v;
  return jsonb_build_object('ok', true, 'repetida', false, 'venta', to_jsonb(v));
end;
$$;

-- LA confirmación: la llaman Jackeline, el Loop, Payphone y Rodrigo. Registra el
-- pago, libera el pedido y cierra la venta; todo o nada. Repetirla no cobra dos veces.
create or replace function crm.confirmar_venta_tienda(
  p_venta text, p_tipo text, p_monto numeric, p_vendedor_pago text, p_quien text,
  p_comprobante text, p_notas text, p_entrega date
) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v crm.ventas_tienda;
  p crm.pedidos;
  v_lineas jsonb;
  v_pago uuid;
  v_total numeric; v_abonado numeric; v_cobrar numeric;
  v_estado text;
begin
  select * into v from crm.ventas_tienda where id = p_venta for update;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'NO_EXISTE'); end if;
  if v.estado = 'PAGADA' then
    return jsonb_build_object('ok', true, 'repetida', true, 'pedido_id', v.pedido_id, 'pago_id', v.pago_id);
  end if;
  if v.estado <> 'ESPERA_PAGO' then return jsonb_build_object('ok', false, 'motivo', 'CANCELADA'); end if;
  if p_monto is null or round(p_monto * 100) < v.esperado_c then
    return jsonb_build_object('ok', false, 'motivo', 'MONTO');
  end if;
  if p_tipo is null or p_tipo not in ('EFECTIVO', 'TRANSFERENCIA', 'TARJETA') then
    raise exception 'Tipo de pago inválido: %', p_tipo;
  end if;
  if v.pedido_id is null then return jsonb_build_object('ok', false, 'motivo', 'SIN_PEDIDO'); end if;
  select * into p from crm.pedidos where pedido_id = v.pedido_id for update;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'SIN_PEDIDO'); end if;
  if p.estado_pedido = 'CANCELADO' then return jsonb_build_object('ok', false, 'motivo', 'CANCELADA'); end if;

  insert into crm.pagos (pedido_id, tipo, monto, estado, foto_comprobante_url, vendedor_id, notas)
  values (v.pedido_id, p_tipo, p_monto, 'PAGADO', nullif(p_comprobante, ''), p_vendedor_pago, nullif(p_notas, ''))
  returning pago_id into v_pago;

  -- Misma cuenta que lib/totalesPedido.js y cuentaComoAbono (lib/transferenciaTienda.js).
  select coalesce(sum(subtotal), 0) into v_total from crm.detalle_pedido
   where pedido_id = v.pedido_id and not coalesce(eliminado, false);
  select coalesce(sum(monto), 0) into v_abonado from crm.pagos
   where pedido_id = v.pedido_id
     and not (upper(coalesce(tipo, '')) = 'TRANSFERENCIA' and upper(coalesce(estado, '')) in ('PENDIENTE', 'RECHAZADO'));
  v_cobrar := v_total + p.valor_envio;

  -- Todo de mostrador: se lo lleva (COMPLETADO) o sale a despacho. Con algo que
  -- hacer, a la fábrica. Si alguien ya movió el pedido a mano, no se devuelve.
  v_estado := case
    when p.estado_pedido <> 'PENDIENTE_FABRICA' then p.estado_pedido
    when exists (select 1 from crm.detalle_pedido d where d.pedido_id = v.pedido_id
                  and not coalesce(d.eliminado, false) and upper(trim(coalesce(d.area, ''))) <> 'ENTREGA EN TIENDA') then 'EN_FABRICA'
    when v.entrega->>'tipo' = 'RETIRO' then 'COMPLETADO'
    else 'DESPACHO' end;

  update crm.pedidos set
    tienda_sin_pagar = false, estado_pedido = v_estado,
    monto_total = v_total, monto_abonado = v_abonado,
    monto_pendiente = greatest(0, v_cobrar - v_abonado),
    estado_pago = case when v_abonado >= v_cobrar then 'PAGADO' else 'ABONO' end,
    fecha_entrega_prometida = coalesce(p_entrega::timestamp at time zone 'UTC', fecha_entrega_prometida),
    fecha_actualizacion = now()
  where pedido_id = v.pedido_id;

  -- Lo apartado ya está vendido. Una prenda borrada del catálogo no traba el cobro.
  v_lineas := (select coalesce(jsonb_agg(l), '[]'::jsonb) from jsonb_array_elements(crm.lineas_sucursal(v.compra)) l
                where exists (select 1 from crm.sucursal s where s.id = l->>'id'));
  if v_lineas <> '[]'::jsonb then perform crm.mover_stock(v_lineas, 'despachar', p_quien); end if;

  update crm.ventas_tienda set estado = 'PAGADA', pago_id = v_pago, confirmada_en = now(),
    confirmada_por = p_quien, actualizada_en = now()
  where id = p_venta;

  return jsonb_build_object('ok', true, 'repetida', false, 'pedido_id', v.pedido_id, 'pago_id', v_pago, 'estado', v_estado);
end;
$$;

-- Avisos que salen UNA vez (factura, Telegram, Meta, hoja…). Se reclaman antes de
-- mandarlos; el que falla se puede repetir hasta 3 veces, el que salió no.
-- La factura que quedó a medias no se repite sola: duplicarla en el SRI no se deshace.
create or replace function crm.reclamar_aviso_tienda(p_venta text, p_clave text) returns boolean
language plpgsql set search_path = '' as $$
declare a jsonb;
begin
  select coalesce(avisos->p_clave, '{}'::jsonb) into a from crm.ventas_tienda where id = p_venta for update;
  if not found or a->>'estado' = 'ok' or coalesce((a->>'intentos')::int, 0) >= 3 then return false; end if;
  if a->>'estado' = 'enviando' and (p_clave = 'factura' or (a->>'en')::timestamptz > now() - interval '2 minutes') then
    return false;
  end if;
  update crm.ventas_tienda set actualizada_en = now(), avisos = avisos || jsonb_build_object(p_clave,
    jsonb_build_object('estado', 'enviando', 'en', now(), 'intentos', coalesce((a->>'intentos')::int, 0) + 1))
  where id = p_venta;
  return true;
end;
$$;

create or replace function crm.cerrar_aviso_tienda(p_venta text, p_clave text, p_ok boolean, p_detalle text) returns void
language sql set search_path = '' as $$
  update crm.ventas_tienda set actualizada_en = now(), avisos = avisos || jsonb_build_object(p_clave,
    coalesce(avisos->p_clave, '{}'::jsonb) || jsonb_build_object(
      'estado', case when p_ok then 'ok' else 'fallo' end, 'en', now(), 'detalle', left(p_detalle, 300)))
  where id = p_venta
$$;

revoke all on function crm.lineas_sucursal(jsonb), crm.crear_venta_tienda(jsonb, text),
  crm.confirmar_venta_tienda(text, text, numeric, text, text, text, text, date),
  crm.reclamar_aviso_tienda(text, text), crm.cerrar_aviso_tienda(text, text, boolean, text)
  from public, anon, authenticated;
grant execute on function crm.lineas_sucursal(jsonb), crm.crear_venta_tienda(jsonb, text),
  crm.confirmar_venta_tienda(text, text, numeric, text, text, text, text, date),
  crm.reclamar_aviso_tienda(text, text), crm.cerrar_aviso_tienda(text, text, boolean, text)
  to service_role;

-- Sus ventas son de mostrador: así las marca el origen del pedido y el Purchase a Meta (lib/canalVenta.js).
insert into crm.vendedores_tienda (nombre, nota)
select 'Autoservicio', 'Tablet de la tienda (Mandi)'
where not exists (select 1 from crm.vendedores_tienda where upper(trim(nombre)) = 'AUTOSERVICIO');
