-- BANCO Y PEDIDOS (25-dic-2026): consulta de pagos para Rodrigo y para el loop del inbox.
-- Solo agrega cosas al esquema `mandarinamoney`; de `crm` únicamente LEE.
-- `mandarinamoney` no está expuesto en PostgREST: se entra por estas funciones, solo service_role.
set lock_timeout = '3s';

-- Unión entre un aviso del banco y el pago registrado en el CRM. La recalcula mm_relacionar().
create table if not exists mandarinamoney.enlaces (
  movimiento_id bigint not null references mandarinamoney.movimientos(id) on delete cascade,
  pago_id uuid not null,
  pedido_id text not null,
  monto numeric not null,
  regla text not null check (regla in ('comprobante','nombre_valor','repartido')),
  creado_en timestamptz not null default now(),
  primary key (movimiento_id, pago_id)
);
create index if not exists enlaces_pago_idx on mandarinamoney.enlaces (pago_id);

-- Qué se preguntó y qué se respondió.
create table if not exists mandarinamoney.consultas (
  id bigint generated always as identity primary key,
  creado_en timestamptz not null default now(),
  origen text not null check (origen in ('loop','crm')),
  valor numeric, comprobante text, nombre text, celular text, pedido_id text,
  estado text not null,
  detalle text not null default '',
  movimiento_id bigint references mandarinamoney.movimientos(id) on delete set null,
  -- Lo que el loop hace con sus reglas de hoy; sirve para comparar en la semana de prueba.
  regla_actual text check (regla_actual in ('confirmar','preguntar'))
);
create index if not exists consultas_fecha_idx on mandarinamoney.consultas (creado_en desc);
create index if not exists consultas_mov_idx on mandarinamoney.consultas (movimiento_id);

-- Claves de máquina: solo el sha256, nunca la clave.
create table if not exists mandarinamoney.claves (
  nombre text primary key, sha256 text not null unique check (sha256 ~ '^[0-9a-f]{64}$'),
  activa boolean not null default true, creado_en timestamptz not null default now()
);
alter table mandarinamoney.enlaces enable row level security;
alter table mandarinamoney.consultas enable row level security;
alter table mandarinamoney.claves enable row level security;
revoke all on mandarinamoney.enlaces, mandarinamoney.consultas, mandarinamoney.claves from public, anon, authenticated;

create or replace function public.mm_relacionar(p_desde timestamptz default now() - interval '60 days')
returns void language plpgsql security definer set search_path = mandarinamoney, pg_temp as $$
begin
  -- Dos lecturas a la vez no se pisan: la segunda usa lo que ya está.
  if not pg_try_advisory_xact_lock(hashtext('mm_relacionar')) then return; end if;
  create temp table _enl on commit drop as
  with av as materialized (
    select m.id, m.banco, m.fecha, m.valor, ltrim(coalesce(m.referencia,''),'0') as r0,
      array(select distinct w from unnest(string_to_array(translate(lower(q.quien),'áéíóúñü','aeiounu'),' ')) w where length(w)>=4) as toks
    from mandarinamoney.movimientos m
    cross join lateral (select coalesce(nullif(m.quien_pago,''),(select l.pagador_nombre from crm.links_pago l where m.banco='PayPhone' and l.transaction_id::text=ltrim(m.referencia,'0') limit 1),'') as quien) q
    where m.tipo_movimiento='ingreso' and coalesce(m.estado_pago,'confirmado')<>'rechazado' and m.fecha>=p_desde
  ), pg as materialized (
    select g.pago_id, g.pedido_id, g.monto, g.fecha, coalesce(g.notas,'') as notas,
      translate(lower(coalesce(g.notas,'')||' '||coalesce(c.nombre,'')),'áéíóúñü','aeiounu') as txt,
      coalesce(g.notas,'') ~* 'comp[a-z.]*[^0-9]{0,4}[0-9]{6,}' as con_comp
    from crm.pagos g join crm.pedidos p on p.pedido_id=g.pedido_id left join crm.clientes c on c.cliente_id=p.cliente_id
    where g.fecha>=p_desde-interval '3 days' and g.tipo<>'EFECTIVO' and g.monto>0 and p.estado_pedido<>'CANCELADO'
  ), comp as (  -- mismo comprobante: TODOS los pagos que lo usan, para ver si se usó de más
    select a.id, g.pago_id, g.pedido_id, g.monto from av a
    join pg g on a.r0 ~ '^[0-9]{6,}$' and position(a.r0 in g.notas)>0 and g.notas ~ ('(^|[^0-9])0*'||a.r0||'([^0-9]|$)')
  ), nom as (
    select a.id, a.valor, a.fecha as fa, g.pago_id, g.pedido_id, g.monto, g.fecha as fg from av a
    join pg g on g.fecha between a.fecha-interval '2 days' and a.fecha+interval '20 days'
    where not exists (select 1 from comp k where k.id=a.id or k.pago_id=g.pago_id)
      and not (a.banco in ('Banco Pichincha','Produbanco') and g.con_comp)
      and (select count(*) from unnest(a.toks) t where position(t in g.txt)>0)>=2
  ), r1 as (select *, row_number() over (partition by pago_id order by abs(extract(epoch from fg-fa)), id) n1 from nom where monto=valor),
  r2 as (select *, row_number() over (partition by id order by abs(extract(epoch from fg-fa)), pago_id) n2 from r1 where n1=1),
  uno as (select id, pago_id, pedido_id, monto from r2 where n2=1),
  libre as (
    select n.*, sum(monto) over (partition by id) suma, count(*) over (partition by id) cuantos, count(*) over (partition by pago_id) avisos
    from nom n where fg<=fa+interval '2 days' and not exists (select 1 from uno u where u.id=n.id or u.pago_id=n.pago_id)
  )
  select id, pago_id, pedido_id, monto, 'comprobante'::text regla from comp
  union all select id, pago_id, pedido_id, monto, 'nombre_valor' from uno
  union all select id, pago_id, pedido_id, monto, 'repartido' from libre where cuantos>=2 and suma=valor and avisos=1;

  delete from mandarinamoney.enlaces e using mandarinamoney.movimientos m
   where m.id=e.movimiento_id and m.fecha>=p_desde
     and not exists (select 1 from _enl n where n.id=e.movimiento_id and n.pago_id=e.pago_id);
  insert into mandarinamoney.enlaces (movimiento_id,pago_id,pedido_id,monto,regla)
  select id,pago_id,pedido_id,monto,regla from _enl
  on conflict (movimiento_id,pago_id) do update set pedido_id=excluded.pedido_id, monto=excluded.monto, regla=excluded.regla
   where (enlaces.pedido_id,enlaces.monto,enlaces.regla) is distinct from (excluded.pedido_id,excluded.monto,excluded.regla);
  drop table _enl;
end $$;

-- Los cobros con su pedido. jsonb: así no lo recorta el tope de 1000 filas.
create or replace function public.mm_banco_pedidos(p_desde timestamptz default now() - interval '60 days')
returns jsonb language plpgsql security definer set search_path = mandarinamoney, pg_temp as $$
declare r jsonb;
begin
  perform public.mm_relacionar(p_desde);
  select coalesce(jsonb_agg(to_jsonb(x) order by x.fecha desc, x.id desc),'[]'::jsonb) into r from (
    select m.id, m.fecha, m.banco, m.valor, coalesce(m.referencia,'') as comprobante,
      coalesce(nullif(m.quien_pago,''), l.pagador_nombre, '') as nombre, l.tienda as link_tienda, l.celular as link_celular,
      exists (select 1 from mandarinamoney.consultas q where q.movimiento_id=m.id and q.origen='loop') as consultado,
      coalesce((select jsonb_agg(jsonb_build_object('pago_id',e.pago_id,'pedido',e.pedido_id,'monto',e.monto,'regla',e.regla,'tienda',p.tienda_id,
          'cliente',trim(c.nombre),'celular',c.celular,'registrado',g.fecha,'foto',coalesce(g.foto_comprobante_url,'')) order by g.fecha)
        from mandarinamoney.enlaces e join crm.pagos g on g.pago_id=e.pago_id join crm.pedidos p on p.pedido_id=e.pedido_id
        left join crm.clientes c on c.cliente_id=p.cliente_id where e.movimiento_id=m.id),'[]'::jsonb) as pagos,
      -- Otro pago igual, del mismo celular y valor, en otro pedido y sin aviso propio: posible repetido.
      coalesce((select jsonb_agg(distinct p2.pedido_id) from mandarinamoney.enlaces e join crm.pagos g on g.pago_id=e.pago_id
        join crm.pedidos p on p.pedido_id=e.pedido_id join crm.clientes c on c.cliente_id=p.cliente_id
        join crm.clientes c2 on right(regexp_replace(c2.celular,'\D','','g'),9)=right(regexp_replace(c.celular,'\D','','g'),9)
        join crm.pedidos p2 on p2.cliente_id=c2.cliente_id and p2.pedido_id<>p.pedido_id and p2.estado_pedido<>'CANCELADO'
        join crm.pagos g2 on g2.pedido_id=p2.pedido_id and g2.monto=g.monto and g2.tipo<>'EFECTIVO' and g2.fecha between g.fecha-interval '3 days' and g.fecha+interval '3 days'
        where e.movimiento_id=m.id and length(regexp_replace(coalesce(c.celular,''),'\D','','g'))>=9
          and not (g2.notas ~* 'comp[a-z.]*[^0-9]{0,4}[0-9]{6,}')
          and not exists (select 1 from mandarinamoney.enlaces e2 where e2.pago_id=g2.pago_id)),'[]'::jsonb) as repetidos
    from mandarinamoney.movimientos m
    left join lateral (select l.pagador_nombre,l.tienda,l.celular from crm.links_pago l where m.banco='PayPhone' and l.transaction_id::text=ltrim(m.referencia,'0') limit 1) l on true
    where m.tipo_movimiento='ingreso' and coalesce(m.estado_pago,'confirmado')<>'rechazado' and m.fecha>=p_desde
  ) x;
  return r;
end $$;

-- ¿Ese comprobante ya está escrito en algún pago del CRM? (DeUna no manda avisos.)
create or replace function public.mm_comprobante_registrado(p_comprobante text)
returns jsonb language sql stable security definer set search_path = mandarinamoney, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('pedido',g.pedido_id,'tienda',p.tienda_id,'monto',g.monto,'registrado',g.fecha,'cliente',trim(c.nombre),'celular',c.celular) order by g.fecha),'[]'::jsonb)
  from crm.pagos g join crm.pedidos p on p.pedido_id=g.pedido_id left join crm.clientes c on c.cliente_id=p.cliente_id
  where p_comprobante ~ '^[1-9][0-9]{5,}$' and p.estado_pedido<>'CANCELADO' and position(p_comprobante in g.notas)>0
    and g.notas ~ ('(^|[^0-9])0*'||p_comprobante||'([^0-9]|$)')
$$;

create or replace function public.mm_consulta_guardar(p jsonb)
returns bigint language sql security definer set search_path = mandarinamoney, pg_temp as $$
  insert into mandarinamoney.consultas (origen,valor,comprobante,nombre,celular,pedido_id,estado,detalle,movimiento_id,regla_actual)
  values (p->>'origen',(p->>'valor')::numeric,p->>'comprobante',p->>'nombre',p->>'celular',p->>'pedido',p->>'estado',coalesce(p->>'detalle',''),(p->>'movimiento_id')::bigint,p->>'regla_actual')
  returning id
$$;

create or replace function public.mm_consultas(p_limite int default 200)
returns jsonb language sql stable security definer set search_path = mandarinamoney, pg_temp as $$
  select coalesce(jsonb_agg(to_jsonb(q) order by q.creado_en desc),'[]'::jsonb)
  from (select * from mandarinamoney.consultas where origen='loop' order by creado_en desc limit least(coalesce(p_limite,200),1000)) q
$$;

create or replace function public.mm_clave_ok(p_sha256 text)
returns boolean language sql stable security definer set search_path = mandarinamoney, pg_temp as $$
  select exists (select 1 from mandarinamoney.claves where sha256=p_sha256 and activa)
$$;

-- Hasta cuándo están al día los avisos.
create or replace function public.mm_corte()
returns timestamptz language sql stable security definer set search_path = mandarinamoney, pg_temp as $$
  select max(fecha) from mandarinamoney.movimientos where tipo_movimiento='ingreso'
$$;

revoke all on function public.mm_relacionar(timestamptz), public.mm_banco_pedidos(timestamptz), public.mm_comprobante_registrado(text),
  public.mm_consulta_guardar(jsonb), public.mm_consultas(int), public.mm_clave_ok(text), public.mm_corte() from public, anon, authenticated;
grant execute on function public.mm_relacionar(timestamptz), public.mm_banco_pedidos(timestamptz), public.mm_comprobante_registrado(text),
  public.mm_consulta_guardar(jsonb), public.mm_consultas(int), public.mm_clave_ok(text), public.mm_corte() to service_role;
-- Pagos con tarjeta o link de ese celular y valor desde que se creó el link.
create or replace function public.mm_link_registrado(p_celular text, p_valor numeric, p_desde timestamptz)
returns jsonb language sql stable security definer set search_path = mandarinamoney, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('pedido',g.pedido_id,'tienda',p.tienda_id,'monto',g.monto,'registrado',g.fecha,'cliente',trim(c.nombre),'celular',c.celular) order by g.fecha),'[]'::jsonb)
  from crm.pagos g join crm.pedidos p on p.pedido_id=g.pedido_id join crm.clientes c on c.cliente_id=p.cliente_id
  where p_celular ~ '^[0-9]{9}$' and right(regexp_replace(c.celular,'\D','','g'),9)=p_celular and g.fecha>=p_desde
    and abs(g.monto-p_valor)<=0.05 and g.tipo in ('TARJETA','LINK_PAGO') and p.estado_pedido<>'CANCELADO'
$$;
revoke all on function public.mm_link_registrado(text,numeric,timestamptz) from public, anon, authenticated;
grant execute on function public.mm_link_registrado(text,numeric,timestamptz) to service_role;
notify pgrst, 'reload schema';
