-- Un número de sticker por cada prenda física de la tienda (Rodrigo, 1-ene-2027).
-- crm.sucursal sigue siendo la prenda (foto, nombre, talla, precio) y su stock sale
-- de CONTAR los números: CATÁLOGO, Nueva Venta y la tablet leen lo mismo de siempre.
-- Las prendas sin sticker siguen por cantidad hasta terminar el conteo.
set lock_timeout = '3s';

alter table crm.sucursal
  add column if not exists con_sticker boolean not null default false,
  add column if not exists archivado_en timestamptz;

create table if not exists crm.sucursal_unidades (
  numero int primary key check (numero between 1 and 999999),
  sucursal_id text not null references crm.sucursal(id),
  estado text not null default 'DISPONIBLE' check (estado in ('DISPONIBLE', 'APARTADA', 'VENDIDA', 'BAJA')),
  venta_id text references crm.ventas_tienda(id),
  linea int,                       -- su posición en la compra de la tablet, desde 1
  pedido_id text references crm.pedidos(pedido_id) on delete set null,
  item_id text,
  motivo text,
  creada_en timestamptz not null default now(),
  creada_por text,
  cambiada_en timestamptz not null default now(),
  cambiada_por text
);
create index if not exists sucursal_unidades_prenda_idx on crm.sucursal_unidades (sucursal_id, estado);
create index if not exists sucursal_unidades_pedido_idx on crm.sucursal_unidades (pedido_id) where pedido_id is not null;
create index if not exists sucursal_unidades_venta_idx on crm.sucursal_unidades (venta_id) where venta_id is not null;

-- Qué pasó con cada número. Solo se agrega.
create table if not exists crm.sucursal_movimientos (
  id bigint generated always as identity primary key,
  numero int not null,
  de text,
  a text not null,
  pedido_id text,
  venta_id text,
  motivo text,
  quien text,
  en timestamptz not null default now()
);
create index if not exists sucursal_movimientos_numero_idx on crm.sucursal_movimientos (numero, id);

alter table crm.sucursal_unidades enable row level security;
alter table crm.sucursal_movimientos enable row level security;
revoke all on crm.sucursal_unidades, crm.sucursal_movimientos from public, anon, authenticated;
grant all on crm.sucursal_unidades, crm.sucursal_movimientos to service_role;

-- El stock de una prenda con sticker no se escribe: se cuenta.
create or replace function crm.sucursal_contar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.con_sticker then
    select count(*) filter (where estado = 'DISPONIBLE'), count(*) filter (where estado = 'APARTADA')
      into new.stock, new.reservado from crm.sucursal_unidades where sucursal_id = new.id;
    new.activo := new.stock > 0;
  end if;
  if new.archivado_en is not null then new.activo := false; end if;
  return new;
end $$;
drop trigger if exists sucursal_contar on crm.sucursal;
create trigger sucursal_contar before insert or update on crm.sucursal
  for each row execute function crm.sucursal_contar();

-- Cada cambio de un número queda en su historial y, si toca un pedido, en la bitácora del pedido.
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
    select new.pedido_id, coalesce(new.cambiada_por, ''), 'STICKER', '', lpad(new.numero::text, greatest(4, length(new.numero::text)), '0') || ' · ' || s.nombre
      from crm.sucursal s where s.id = new.sucursal_id;
  elsif v_de = 'VENDIDA' and old.pedido_id is not null then
    insert into crm.logs_pedidos (pedido_id, usuario, campo, valor_antes, valor_despues)
    values (old.pedido_id, coalesce(new.cambiada_por, ''), 'STICKER', lpad(new.numero::text, greatest(4, length(new.numero::text)), '0'), 'vuelve a la tienda');
  end if;
  return null;
end $$;
drop trigger if exists sucursal_unidad_cambio on crm.sucursal_unidades;
create trigger sucursal_unidad_cambio after insert or update on crm.sucursal_unidades
  for each row execute function crm.sucursal_unidad_cambio();

-- «Llegó una prenda»: la prenda y sus números, todo o nada. Con un id que ya existe
-- solo le suma números. → {ok, id} | {ok:false, repetidos:[{numero,nombre,talla,estado}]}
create or replace function crm.registrar_prenda(p_prenda jsonb, p_numeros int[], p_quien text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_id text := p_prenda->>'id';
  v_rep jsonb;
begin
  if coalesce(v_id, '') = '' then raise exception 'Falta la prenda'; end if;
  if coalesce(cardinality(p_numeros), 0) not between 1 and 100
     or exists (select 1 from unnest(p_numeros) n where n is null or n not between 1 and 999999) then
    raise exception 'Números de sticker inválidos';
  end if;
  if (select count(distinct n) from unnest(p_numeros) n) <> cardinality(p_numeros) then
    raise exception 'Hay un número de sticker repetido';
  end if;
  -- De a uno: dos registros a la vez con el mismo número no chocan, el segundo se entera.
  perform pg_advisory_xact_lock(hashtext('crm.sucursal_unidades'));
  select jsonb_agg(jsonb_build_object('numero', u.numero, 'nombre', s.nombre, 'talla', s.talla, 'estado', u.estado) order by u.numero)
    into v_rep from crm.sucursal_unidades u join crm.sucursal s on s.id = u.sucursal_id where u.numero = any(p_numeros);
  if v_rep is not null then return jsonb_build_object('ok', false, 'repetidos', v_rep); end if;

  perform 1 from crm.sucursal where id = v_id for update;
  if not found then
    if coalesce(trim(p_prenda->>'nombre'), '') = '' then raise exception 'Falta el nombre'; end if;
    insert into crm.sucursal (id, nombre, tienda, talla, color, precio, foto_url, creado_por, modificado_por)
    values (v_id, trim(p_prenda->>'nombre'), coalesce(p_prenda->>'tienda', 'Mandarina'), coalesce(nullif(p_prenda->>'talla', ''), 'U'),
            coalesce(p_prenda->>'color', ''), coalesce((p_prenda->>'precio')::numeric, 0), coalesce(p_prenda->>'foto_url', ''), p_quien, p_quien);
  end if;
  insert into crm.sucursal_unidades (numero, sucursal_id, creada_por, cambiada_por)
  select n, v_id, p_quien, p_quien from unnest(p_numeros) n;
  update crm.sucursal set con_sticker = true, archivado_en = null, ultima_modificacion = now(), modificado_por = p_quien where id = v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- Mueve prendas TODO o NADA. Cada línea: {id, cantidad} o {id, numeros:[147]}, y si se
-- sabe, {venta_id, linea} (tablet: queda APARTADA) o {pedido_id, item_id} (queda VENDIDA).
--   vender     con sticker: los números pedidos o, sin ellos, los más antiguos
--   despachar  lo apartado queda vendido
--   cancelar   vuelve a estar disponible
-- Sin sticker: por cantidad, igual que antes (stock y reservado, nunca bajo cero).
-- → {ok, faltan:[{id, hay, numeros?}]}
create or replace function crm.mover_stock(p_lineas jsonb, p_accion text, p_usuario text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_faltan jsonb := '[]'::jsonb;
  v_desde text[] := case p_accion when 'vender' then array['DISPONIBLE'] when 'despachar' then array['APARTADA'] else array['APARTADA', 'VENDIDA'] end;
  v_pedidos int[];
  v_nums int[];
  v_n int;
  l jsonb;
begin
  if p_accion is null or p_accion not in ('vender', 'despachar', 'cancelar') then
    raise exception 'Acción de stock inválida: %', p_accion;
  end if;
  if jsonb_typeof(p_lineas) is distinct from 'array' or jsonb_array_length(p_lineas) = 0 then
    raise exception 'Sin prendas que mover';
  end if;
  if exists (select 1 from jsonb_array_elements(p_lineas) x where coalesce(x->>'id', '') = ''
             or (x ? 'cantidad' and coalesce(x->>'cantidad', '') !~ '^[1-9][0-9]{0,3}$')
             or not (x ? 'cantidad' or x ? 'numeros')
             or (x ? 'numeros' and (jsonb_typeof(x->'numeros') <> 'array' or jsonb_array_length(x->'numeros') = 0
                 or (x ? 'cantidad' and jsonb_array_length(x->'numeros') <> (x->>'cantidad')::int)))) then
    raise exception 'Cantidad inválida';
  end if;

  -- Siempre en el mismo orden: dos compras con las mismas prendas no se traban entre sí.
  perform 1 from crm.sucursal s
   where s.id in (select x->>'id' from jsonb_array_elements(p_lineas) x)
   order by s.id for update;

  begin
    -- Sin sticker (o que no existe): la misma prenda en dos líneas se suma antes de comparar.
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'hay', coalesce(s.stock, 0)) order by x.id), '[]'::jsonb)
      into v_faltan
      from (select e->>'id' as id, sum(coalesce((e->>'cantidad')::int, jsonb_array_length(e->'numeros'))) as n, bool_or(e ? 'numeros') as pide_numero
              from jsonb_array_elements(p_lineas) e group by 1) x
      left join crm.sucursal s on s.id = x.id
     where s.id is null or (not s.con_sticker and (x.pide_numero or (p_accion = 'vender' and coalesce(s.stock, 0) < x.n)));

    -- Con sticker: primero las que piden un número, para que nadie se lo lleve antes.
    for l in select e from jsonb_array_elements(p_lineas) with ordinality t(e, o) join crm.sucursal s on s.id = e->>'id' and s.con_sticker
             order by (e ? 'numeros') desc, o loop
      if l ? 'numeros' then
        v_pedidos := array(select jsonb_array_elements_text(l->'numeros')::int);
        v_n := cardinality(v_pedidos);
        v_nums := array(select numero from crm.sucursal_unidades
                         where sucursal_id = l->>'id' and numero = any(v_pedidos) and estado = any(v_desde));
      else
        v_pedidos := null;
        v_n := (l->>'cantidad')::int;
        v_nums := array(select numero from crm.sucursal_unidades
                         where sucursal_id = l->>'id' and estado = any(v_desde)
                           and (p_accion = 'vender' or venta_id = l->>'venta_id' or pedido_id = l->>'pedido_id')
                         order by creada_en, numero limit v_n);
      end if;
      if cardinality(v_nums) < v_n then
        v_faltan := v_faltan || jsonb_build_object('id', l->>'id',
          'hay', (select count(*) from crm.sucursal_unidades where sucursal_id = l->>'id' and estado = 'DISPONIBLE'),
          'numeros', to_jsonb(array(select unnest(v_pedidos) except select unnest(v_nums))));
        continue;
      end if;
      update crm.sucursal_unidades set
        estado = case when p_accion = 'cancelar' then 'DISPONIBLE'
                      when p_accion = 'despachar' or l ? 'pedido_id' then 'VENDIDA'
                      when l ? 'venta_id' then 'APARTADA' else 'VENDIDA' end,
        venta_id  = case when p_accion = 'cancelar' then null else coalesce(l->>'venta_id', venta_id) end,
        linea     = case when p_accion = 'cancelar' then null else coalesce((l->>'linea')::int, linea) end,
        pedido_id = case when p_accion = 'cancelar' then null else coalesce(l->>'pedido_id', pedido_id) end,
        item_id   = case when p_accion = 'cancelar' then null else coalesce(l->>'item_id', item_id) end,
        motivo = null, cambiada_en = now(), cambiada_por = p_usuario
      where numero = any(v_nums);
    end loop;

    if v_faltan <> '[]'::jsonb then raise exception using errcode = 'P0F01', message = 'faltan'; end if;
  exception when sqlstate 'P0F01' then
    -- Deshace lo que ya se había movido en este bloque.
    return jsonb_build_object('ok', false, 'faltan', v_faltan);
  end;

  update crm.sucursal s set
    stock = case p_accion when 'vender' then coalesce(s.stock, 0) - x.n
                          when 'cancelar' then coalesce(s.stock, 0) + x.n else s.stock end,
    reservado = case p_accion when 'vender' then coalesce(s.reservado, 0) + x.n
                              else greatest(0, coalesce(s.reservado, 0) - x.n) end,
    activo = case when p_accion = 'vender' and coalesce(s.stock, 0) - x.n <= 0 then false
                  when p_accion = 'cancelar' then true else s.activo end,
    ultima_modificacion = now(),
    modificado_por = coalesce(p_usuario, '')
  from (select e->>'id' as id, sum(coalesce((e->>'cantidad')::int, jsonb_array_length(e->'numeros')))::int as n
          from jsonb_array_elements(p_lineas) e group by 1) x
  where s.id = x.id;   -- en las que tienen sticker, sucursal_contar() pone el conteo

  return jsonb_build_object('ok', true, 'faltan', '[]'::jsonb);
end;
$$;

-- Devuelve a la tienda los números de un pedido, de una de sus prendas o de una compra
-- de la tablet. Repetirla no hace nada.
create or replace function crm.liberar_unidades(p_pedido text, p_item text, p_venta text, p_quien text, p_motivo text) returns int
language plpgsql set search_path = '' as $$
declare v_ids text[]; v_n int;
begin
  v_ids := array(select distinct sucursal_id from crm.sucursal_unidades where estado in ('APARTADA', 'VENDIDA')
                  and (pedido_id = p_pedido or item_id = p_item or venta_id = p_venta));
  if cardinality(v_ids) = 0 then return 0; end if;
  perform 1 from crm.sucursal where id = any(v_ids) order by id for update;
  update crm.sucursal_unidades set estado = 'DISPONIBLE', venta_id = null, linea = null, pedido_id = null, item_id = null,
    motivo = p_motivo, cambiada_en = now(), cambiada_por = p_quien
   where estado in ('APARTADA', 'VENDIDA') and (pedido_id = p_pedido or item_id = p_item or venta_id = p_venta);
  get diagnostics v_n = row_count;
  update crm.sucursal set ultima_modificacion = now(), modificado_por = p_quien where id = any(v_ids);
  return v_n;
end $$;

-- Anular el pedido o quitarle la prenda devuelve el número, desde cualquier pantalla.
create or replace function crm.sucursal_al_anular() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'pedidos' then
    perform crm.liberar_unidades(new.pedido_id, null, null, 'CRM', 'pedido ' || new.pedido_id || ' anulado');
  else
    perform crm.liberar_unidades(null, new.item_id, null, 'CRM', 'se quitó del pedido ' || new.pedido_id);
  end if;
  return null;
end $$;
drop trigger if exists sucursal_al_anular on crm.pedidos;
create trigger sucursal_al_anular after update of estado_pedido on crm.pedidos
  for each row when (new.estado_pedido = 'CANCELADO' and old.estado_pedido is distinct from 'CANCELADO')
  execute function crm.sucursal_al_anular();
drop trigger if exists sucursal_al_quitar on crm.detalle_pedido;
create trigger sucursal_al_quitar after update of eliminado on crm.detalle_pedido
  for each row when (new.eliminado and not coalesce(old.eliminado, false))
  execute function crm.sucursal_al_anular();

-- Se entregó otra igual: el pedido pasa de un número al otro.
create or replace function crm.cambiar_unidad(p_de int, p_a int, p_quien text) returns void
language plpgsql set search_path = '' as $$
declare d crm.sucursal_unidades; a crm.sucursal_unidades; v_id text;
begin
  select sucursal_id into v_id from crm.sucursal_unidades where numero = p_de;
  perform 1 from crm.sucursal where id = v_id for update;
  select * into d from crm.sucursal_unidades where numero = p_de;
  select * into a from crm.sucursal_unidades where numero = p_a;
  if d.numero is null or d.estado not in ('APARTADA', 'VENDIDA') then raise exception 'El sticker % no está en ninguna compra', p_de; end if;
  if a.numero is null or a.estado <> 'DISPONIBLE' then raise exception 'El sticker % no está disponible', p_a; end if;
  if a.sucursal_id <> d.sucursal_id then raise exception 'El sticker % es de otra prenda', p_a; end if;
  update crm.sucursal_unidades set estado = 'DISPONIBLE', venta_id = null, linea = null, pedido_id = null, item_id = null,
    motivo = 'se entregó el ' || p_a, cambiada_en = now(), cambiada_por = p_quien where numero = p_de;
  update crm.sucursal_unidades set estado = d.estado, venta_id = d.venta_id, linea = d.linea, pedido_id = d.pedido_id, item_id = d.item_id,
    motivo = 'en lugar del ' || p_de, cambiada_en = now(), cambiada_por = p_quien where numero = p_a;
  update crm.sucursal set ultima_modificacion = now(), modificado_por = p_quien where id = v_id;
end $$;

-- Jackeline lo escribió mal: el número equivocado nunca se pegó, así que queda libre.
create or replace function crm.corregir_numero(p_de int, p_a int, p_quien text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_a is null or p_a not between 1 and 999999 then raise exception 'Número de sticker inválido'; end if;
  perform pg_advisory_xact_lock(hashtext('crm.sucursal_unidades'));
  if exists (select 1 from crm.sucursal_unidades where numero = p_a) then raise exception 'El sticker % ya está usado', p_a; end if;
  update crm.sucursal_unidades set numero = p_a, motivo = 'antes decía ' || p_de, cambiada_en = now(), cambiada_por = p_quien
   where numero = p_de and estado = 'DISPONIBLE';
  if not found then raise exception 'El sticker % no está disponible: no se puede corregir', p_de; end if;
end $$;

create or replace function crm.baja_unidad(p_numero int, p_motivo text, p_quien text) returns void
language plpgsql set search_path = '' as $$
declare v_id text;
begin
  if coalesce(trim(p_motivo), '') = '' then raise exception 'Escribe por qué sale del inventario'; end if;
  select sucursal_id into v_id from crm.sucursal_unidades where numero = p_numero;
  perform 1 from crm.sucursal where id = v_id for update;
  update crm.sucursal_unidades set estado = 'BAJA', motivo = trim(p_motivo), cambiada_en = now(), cambiada_por = p_quien
   where numero = p_numero and estado = 'DISPONIBLE';
  if not found then raise exception 'El sticker % no está disponible: no se puede dar de baja', p_numero; end if;
  update crm.sucursal set ultima_modificacion = now(), modificado_por = p_quien where id = v_id;
end $$;

-- La venta de la tablet aparta por número. Cada línea recuerda su puesto en la compra.
create or replace function crm.lineas_sucursal(p_compra jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', l->>'clave', 'cantidad', (l->>'cantidad')::int,
           'numeros', l->'numeros', 'linea', o)) order by o), '[]'::jsonb)
  from jsonb_array_elements(p_compra->'lineas') with ordinality t(l, o) where l->>'origen' = 'SUCURSAL'
$$;

do $mig$
declare v text;
begin
  -- Solo cambian estas líneas de las dos funciones de la venta; si no están tal cual, se cancela todo.
  v := pg_get_functiondef('crm.crear_venta_tienda(jsonb,text)'::regprocedure);
  if v !~ 'venta_id' then
    if position('insert into crm.ventas_tienda (' in v) = 0 or position(E'  if v_lineas <> \'[]\'::jsonb then\n' in v) = 0 then raise exception 'crear_venta_tienda cambió'; end if;
    -- La prenda apunta a la venta: primero se inserta la venta y luego se aparta, en la misma transacción.
    v := replace(v, E'  if v_lineas <> \'[]\'::jsonb then\n    v_stock := crm.mover_stock(v_lineas, \'vender\', p_quien);\n    if not (v_stock->>\'ok\')::boolean then\n      return jsonb_build_object(\'ok\', false, \'faltan\', v_stock->\'faltan\');\n    end if;\n  end if;\n', '');
    v := replace(v, E'  returning * into v;\n', E'  returning * into v;\n\n  if v_lineas <> \'[]\'::jsonb then\n    select jsonb_agg(l || jsonb_build_object(\'venta_id\', v.id)) into v_lineas from jsonb_array_elements(v_lineas) l;\n    v_stock := crm.mover_stock(v_lineas, \'vender\', p_quien);\n    if not (v_stock->>\'ok\')::boolean then\n      delete from crm.ventas_tienda where id = v.id;\n      return jsonb_build_object(\'ok\', false, \'faltan\', v_stock->\'faltan\');\n    end if;\n  end if;\n');
    if v !~ 'delete from crm.ventas_tienda' or (length(v) - length(replace(v, 'crm.mover_stock(', ''))) <> length('crm.mover_stock(') then raise exception 'crear_venta_tienda no quedó bien'; end if;
    execute v;
  end if;

  v := pg_get_functiondef('crm.confirmar_venta_tienda(text,text,numeric,text,text,text,text,date)'::regprocedure);
  if v !~ 'sucursal_unidades' then
    if position('where s.id = l->>''id''));' in v) = 0 or position('  update crm.ventas_tienda set estado = ''PAGADA''' in v) = 0 then raise exception 'confirmar_venta_tienda cambió'; end if;
    v := replace(v, 'where s.id = l->>''id''));', 'where s.id = l->>''id'' and not s.con_sticker));');
    v := replace(v, '  update crm.ventas_tienda set estado = ''PAGADA''', E'  perform 1 from crm.sucursal where id in (select sucursal_id from crm.sucursal_unidades where venta_id = p_venta) order by id for update;\n  update crm.sucursal_unidades set estado = \'VENDIDA\', pedido_id = coalesce(pedido_id, v.pedido_id), cambiada_en = now(), cambiada_por = p_quien\n   where venta_id = p_venta and estado = \'APARTADA\';\n  update crm.sucursal set ultima_modificacion = now(), modificado_por = p_quien\n   where id in (select sucursal_id from crm.sucursal_unidades where venta_id = p_venta);\n\n  update crm.ventas_tienda set estado = ''PAGADA''');
    execute v;
  end if;
end $mig$;

revoke all on function crm.sucursal_contar(), crm.sucursal_unidad_cambio(), crm.sucursal_al_anular(),
  crm.registrar_prenda(jsonb, int[], text), crm.mover_stock(jsonb, text, text), crm.liberar_unidades(text, text, text, text, text),
  crm.cambiar_unidad(int, int, text), crm.corregir_numero(int, int, text), crm.baja_unidad(int, text, text), crm.lineas_sucursal(jsonb)
  from public, anon, authenticated;
grant execute on function crm.sucursal_contar(), crm.sucursal_unidad_cambio(), crm.sucursal_al_anular(),
  crm.registrar_prenda(jsonb, int[], text), crm.mover_stock(jsonb, text, text), crm.liberar_unidades(text, text, text, text, text),
  crm.cambiar_unidad(int, int, text), crm.corregir_numero(int, int, text), crm.baja_unidad(int, text, text), crm.lineas_sucursal(jsonb)
  to service_role;
