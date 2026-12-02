-- crm.tablero_admin — el INICIO de ADMIN (dic-2026).
--
-- Es HERMANA de crm.resumen_inicio, no su reemplazo: resumen_inicio sigue
-- sirviendo a VENDEDOR, YAW, DESPACHO y DISEÑO. Esta solo la llama
-- /api/inicio/tablero, que exige ADMIN, así que aquí no hay recorte por rol.
--
-- Las FECHAS llegan resueltas desde lib/tablero.js (que tiene pruebas): el
-- período, el período de comparación y el tramo del gráfico diario. La base
-- solo filtra y suma.
--
-- ☠️ Reglas que cambian números respecto de resumen_inicio, a propósito:
--   · Los CANCELADO no suman en ningún lado (eran 8 pedidos y $502 al 1-dic).
--   · Las UNIDADES se suman aquí (detalle_pedido pasa de 1000 filas: el tope
--     de PostgREST ya se comió prendas en el INICIO viejo).
--
-- ☠️ Los selectores se CRUZAN, como en resumen_inicio: cada lista (tienda,
-- vendedor, origen, pago, ciudad) obedece a todos los filtros MENOS el suyo.
-- Si se filtrara a sí misma, al elegir YAW se quedaría con YAW sola y no
-- habría cómo saltar a otra tienda.
--
-- ⚠️ El evolutivo ignora el PERÍODO (es el mando con el que se elige el mes) y
-- los atrasados también (son de HOY, no del período mirado).
create or replace function crm.tablero_admin(
  p_desde date,
  p_hasta date,
  p_cmp_desde date default null,
  p_cmp_hasta date default null,
  p_serie_desde date default null,
  p_serie_hasta date default null,
  p_tienda text default null,
  p_vendedor text default null,
  p_origen text default null,
  p_pago text default null,
  p_ciudad text default null
) returns jsonb
language sql
stable
as $function$
with hoy as (select (now() at time zone 'America/Guayaquil')::date as d),
base as (
  select p.*,
         (p.fecha_pedido at time zone 'America/Guayaquil')::date as dia,
         coalesce(nullif(p.tienda_id,''),     '(sin tienda)')   as k_tienda,
         coalesce(nullif(p.vendedor_id,''),   '(sin vendedor)') as k_vendedor,
         coalesce(nullif(p.origen,''),        'sin_rastro')     as k_origen,
         coalesce(nullif(p.estado_pago,''),   '(sin estado)')   as k_pago,
         coalesce(nullif(p.ciudad_pedido,''), '(sin ciudad)')   as k_ciudad
  from crm.pedidos p
  where p.estado_pedido is distinct from 'CANCELADO'
),
-- Cada pedido con la marca de qué filtros cumple: así cada lista puede
-- ignorar el suyo sin repetir cinco veces el WHERE.
marcado as (
  select b.*,
         (p_tienda   is null or b.k_tienda   = p_tienda)   as ok_t,
         (p_vendedor is null or b.k_vendedor = p_vendedor) as ok_v,
         (p_origen   is null or b.k_origen   = p_origen)   as ok_o,
         (p_pago     is null or b.k_pago     = p_pago)     as ok_p,
         (p_ciudad   is null or b.k_ciudad   = p_ciudad)   as ok_c,
         (b.dia between p_desde and p_hasta)               as en_periodo
  from base b
),
filtrado as (select * from marcado where ok_t and ok_v and ok_o and ok_p and ok_c),
periodo as (select * from filtrado where en_periodo),
comparado as (select * from filtrado where p_cmp_desde is not null and dia between p_cmp_desde and p_cmp_hasta),
unidades as (
  select d.pedido_id, sum(coalesce(d.cantidad,0)) as u
  from crm.detalle_pedido d
  where d.eliminado = false
  group by 1
),
kpi_p as (
  select count(*) as pedidos,
         coalesce(sum(coalesce(p.monto_total,0)),0) as monto,
         coalesce(sum(coalesce(u.u,0)),0) as unidades,
         coalesce(sum(coalesce(p.monto_abonado,0)),0) as cobrado,
         coalesce(sum(greatest(0, coalesce(p.monto_pendiente,0))),0) as por_cobrar
  from periodo p left join unidades u using (pedido_id)
),
kpi_c as (
  select count(*) as pedidos,
         coalesce(sum(coalesce(p.monto_total,0)),0) as monto,
         coalesce(sum(coalesce(u.u,0)),0) as unidades,
         coalesce(sum(coalesce(p.monto_abonado,0)),0) as cobrado,
         coalesce(sum(greatest(0, coalesce(p.monto_pendiente,0))),0) as por_cobrar
  from comparado p left join unidades u using (pedido_id)
),
-- La serie diaria sale de `filtrado` (sin el período): si se elige UN día,
-- el gráfico sigue pintando el mes entero y solo resalta ese día.
serie as (
  select generate_series(p_serie_desde, p_serie_hasta, interval '1 day')::date as dia
  where p_serie_desde is not null
),
por_dia as (
  select f.dia, count(*) as n, sum(coalesce(f.monto_total,0)) as monto, sum(coalesce(u.u,0)) as unidades
  from filtrado f left join unidades u using (pedido_id)
  where p_serie_desde is not null and f.dia between p_serie_desde and p_serie_hasta
  group by 1
),
-- El comparado, alineado día a día con la serie: el día i de la serie contra
-- el día i desde p_cmp_desde.
serie_cmp as (
  select s.dia, (p_cmp_desde + (s.dia - p_serie_desde))::date as dia_cmp
  from serie s
  where p_cmp_desde is not null
),
por_dia_cmp as (
  select f.dia, sum(coalesce(f.monto_total,0)) as monto
  from filtrado f
  where p_cmp_desde is not null
  group by 1
),
meses as (
  select generate_series(
           make_date(extract(year from p_hasta)::int, 1, 1),
           make_date(extract(year from p_hasta)::int, 12, 1),
           interval '1 month')::date as mes
),
evo as (
  select date_trunc('month', f.dia)::date as mes, f.k_tienda,
         count(*) as n, sum(coalesce(f.monto_total,0)) as monto, sum(coalesce(u.u,0)) as unidades
  from filtrado f left join unidades u using (pedido_id)
  where extract(year from f.dia) = extract(year from p_hasta)
  group by 1, 2
),
prendas as (
  select coalesce(nullif(d.producto_nombre,''), '(sin nombre)') as producto,
         sum(coalesce(d.cantidad,0)) as unidades,
         sum(coalesce(d.subtotal,0)) as monto
  from crm.detalle_pedido d join periodo p using (pedido_id)
  where d.eliminado = false
  group by 1
  order by 2 desc, 3 desc
  limit 8
),
atrasados as (
  select f.pedido_id, f.fecha_entrega_prometida, f.monto_total, f.estado_pedido,
         c.nombre, c.celular
  from filtrado f
  left join crm.clientes c on c.cliente_id = f.cliente_id, hoy
  where f.fecha_entrega_prometida is not null
    and (f.fecha_entrega_prometida at time zone 'UTC')::date < hoy.d
    and f.estado_pedido not in ('ENTREGADO','CANCELADO','COMPLETADO','DESPACHO')
)
select jsonb_build_object(
  'kpis', (select jsonb_build_object('pedidos', pedidos, 'monto', monto, 'unidades', unidades,
                                     'cobrado', cobrado, 'porCobrar', por_cobrar) from kpi_p),
  'kpisComparado', case when p_cmp_desde is null then null else
    (select jsonb_build_object('pedidos', pedidos, 'monto', monto, 'unidades', unidades,
                               'cobrado', cobrado, 'porCobrar', por_cobrar) from kpi_c) end,
  'porDia', (select coalesce(jsonb_agg(jsonb_build_object(
        'dia', to_char(s.dia, 'YYYY-MM-DD'),
        'monto', coalesce(v.monto, 0), 'pedidos', coalesce(v.n, 0), 'unidades', coalesce(v.unidades, 0))
      order by s.dia), '[]'::jsonb)
      from serie s left join por_dia v on v.dia = s.dia),
  'porDiaComparado', (select coalesce(jsonb_agg(jsonb_build_object(
        'dia', to_char(sc.dia_cmp, 'YYYY-MM-DD'), 'monto', coalesce(v.monto, 0))
      order by sc.dia), '[]'::jsonb)
      from serie_cmp sc left join por_dia_cmp v on v.dia = sc.dia_cmp),
  'evolutivo', (select jsonb_agg(jsonb_build_object(
        'mes', to_char(m.mes, 'YYYY-MM'),
        'monto',    coalesce((select sum(monto)    from evo e where e.mes = m.mes), 0),
        'pedidos',  coalesce((select sum(n)        from evo e where e.mes = m.mes), 0),
        'unidades', coalesce((select sum(unidades) from evo e where e.mes = m.mes), 0),
        'porTienda', coalesce((select jsonb_object_agg(e.k_tienda, jsonb_build_object(
              'monto', e.monto, 'pedidos', e.n, 'unidades', e.unidades))
            from evo e where e.mes = m.mes), '{}'::jsonb))
      order by m.mes) from meses m),
  'porTienda', (select coalesce(jsonb_object_agg(k, jsonb_build_object('monto', monto, 'pedidos', n)), '{}'::jsonb) from (
      select k_tienda k, sum(coalesce(monto_total,0)) monto, count(*) n from marcado
      where en_periodo and ok_v and ok_o and ok_p and ok_c group by 1) x),
  'porVendedor', (select coalesce(jsonb_object_agg(k, jsonb_build_object('monto', monto, 'pedidos', n)), '{}'::jsonb) from (
      select k_vendedor k, sum(coalesce(monto_total,0)) monto, count(*) n from marcado
      where en_periodo and ok_t and ok_o and ok_p and ok_c group by 1) x),
  'porOrigen', (select coalesce(jsonb_object_agg(k, jsonb_build_object('monto', monto, 'pedidos', n)), '{}'::jsonb) from (
      select k_origen k, sum(coalesce(monto_total,0)) monto, count(*) n from marcado
      where en_periodo and ok_t and ok_v and ok_p and ok_c group by 1) x),
  'porPago', (select coalesce(jsonb_object_agg(k, jsonb_build_object('monto', monto, 'pedidos', n)), '{}'::jsonb) from (
      select k_pago k, sum(coalesce(monto_total,0)) monto, count(*) n from marcado
      where en_periodo and ok_t and ok_v and ok_o and ok_c group by 1) x),
  'porCiudad', (select coalesce(jsonb_object_agg(k, jsonb_build_object('monto', monto, 'pedidos', n)), '{}'::jsonb) from (
      select k_ciudad k, sum(coalesce(monto_total,0)) monto, count(*) n from marcado
      where en_periodo and ok_t and ok_v and ok_o and ok_p group by 1) x),
  'topPrendas', (select coalesce(jsonb_agg(jsonb_build_object('producto', producto, 'unidades', unidades, 'monto', monto)), '[]'::jsonb) from prendas),
  'atrasados', (select coalesce(jsonb_agg(jsonb_build_object(
        'PEDIDO_ID', pedido_id, 'FECHA_ENTREGA_PROMETIDA', fecha_entrega_prometida,
        'MONTO_TOTAL', monto_total, 'ESTADO_PEDIDO', estado_pedido,
        'CLIENTE', nombre, 'CELULAR', celular)
      order by fecha_entrega_prometida), '[]'::jsonb) from atrasados),
  'porEstado', jsonb_build_object(
     'PENDIENTE_FABRICA', (select count(*) from periodo where estado_pedido='PENDIENTE_FABRICA'),
     'EN_FABRICA',        (select count(*) from periodo where estado_pedido='EN_FABRICA'),
     'DESPACHO',          (select count(*) from periodo where estado_pedido='DESPACHO'),
     'ENTREGADO',         (select count(*) from periodo where estado_pedido='ENTREGADO'),
     'COMPLETADO',        (select count(*) from periodo where estado_pedido='COMPLETADO')),
  'primerPedido', (select to_char(min(dia), 'YYYY-MM-DD') from base),
  'hoyEcuador',   (select to_char(d, 'YYYY-MM-DD') from hoy),
  'filtro', jsonb_build_object(
     'desde', to_char(p_desde, 'YYYY-MM-DD'), 'hasta', to_char(p_hasta, 'YYYY-MM-DD'),
     'cmpDesde', to_char(p_cmp_desde, 'YYYY-MM-DD'), 'cmpHasta', to_char(p_cmp_hasta, 'YYYY-MM-DD'),
     'tienda', p_tienda, 'vendedor', p_vendedor, 'origen', p_origen, 'pago', p_pago, 'ciudad', p_ciudad)
);
$function$;

-- Solo el service_role (la ruta del servidor) la llama.
revoke all on function crm.tablero_admin(date,date,date,date,date,date,text,text,text,text,text) from public, anon, authenticated;
grant execute on function crm.tablero_admin(date,date,date,date,date,date,text,text,text,text,text) to service_role;

-- ── Consulta de control (Task 2, Step 1) ────────────────────────────────────
-- Noviembre 2026 crudo, sin cancelados. kpis de la función tiene que dar lo mismo:
-- with p as (select * from crm.pedidos where estado_pedido is distinct from 'CANCELADO'
--   and (fecha_pedido at time zone 'America/Guayaquil')::date between '2026-11-01' and '2026-11-30')
-- select count(*) pedidos,
--   (select coalesce(sum(cantidad),0) from crm.detalle_pedido d where d.eliminado=false
--      and d.pedido_id in (select pedido_id from p)) unidades,
--   sum(monto_total) monto, sum(monto_abonado) cobrado,
--   sum(greatest(0,coalesce(monto_pendiente,0))) por_cobrar from p;
