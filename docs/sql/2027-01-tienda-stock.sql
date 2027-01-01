-- Mandi vende en la tienda, tarea 3: el stock de Sucursal se mueve TODO o NADA.
-- Antes se leía y luego se escribía: dos ventas a la vez se llevaban la misma
-- última prenda, y una línea de 2 descontaba 1.
--   vender     stock − n, reservado + n; en 0 queda inactivo
--   despachar  reservado − n (nunca bajo cero)
--   cancelar   stock + n, reservado − n, y se reactiva
-- p_lineas = [{"id":"SUC-1","cantidad":2}]. Devuelve {ok, faltan:[{id, hay}]}.
set lock_timeout = '3s';

create or replace function crm.mover_stock(p_lineas jsonb, p_accion text, p_usuario text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_faltan jsonb;
begin
  if p_accion is null or p_accion not in ('vender', 'despachar', 'cancelar') then
    raise exception 'Acción de stock inválida: %', p_accion;
  end if;
  if jsonb_typeof(p_lineas) is distinct from 'array' or jsonb_array_length(p_lineas) = 0 then
    raise exception 'Sin prendas que mover';
  end if;
  if exists (select 1 from jsonb_array_elements(p_lineas) l
             where coalesce(l->>'id', '') = '' or coalesce(l->>'cantidad', '') !~ '^[1-9][0-9]{0,3}$') then
    raise exception 'Cantidad inválida';
  end if;

  -- Siempre en el mismo orden: dos compras con las mismas prendas no se traban entre sí.
  perform 1 from crm.sucursal s
   where s.id in (select l->>'id' from jsonb_array_elements(p_lineas) l)
   order by s.id for update;

  -- La misma prenda en dos líneas se suma antes de comparar.
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'hay', coalesce(s.stock, 0)) order by x.id), '[]'::jsonb)
    into v_faltan
    from (select l->>'id' as id, sum((l->>'cantidad')::int) as n
            from jsonb_array_elements(p_lineas) l group by 1) x
    left join crm.sucursal s on s.id = x.id
   where s.id is null or (p_accion = 'vender' and coalesce(s.stock, 0) < x.n);
  if v_faltan <> '[]'::jsonb then
    return jsonb_build_object('ok', false, 'faltan', v_faltan);
  end if;

  update crm.sucursal s set
    stock = case p_accion when 'vender' then coalesce(s.stock, 0) - x.n
                          when 'cancelar' then coalesce(s.stock, 0) + x.n else s.stock end,
    reservado = case p_accion when 'vender' then coalesce(s.reservado, 0) + x.n
                              else greatest(0, coalesce(s.reservado, 0) - x.n) end,
    activo = case when p_accion = 'vender' and coalesce(s.stock, 0) - x.n <= 0 then false
                  when p_accion = 'cancelar' then true else s.activo end,
    ultima_modificacion = now(),
    modificado_por = coalesce(p_usuario, '')
  from (select l->>'id' as id, sum((l->>'cantidad')::int)::int as n
          from jsonb_array_elements(p_lineas) l group by 1) x
  where s.id = x.id;

  return jsonb_build_object('ok', true, 'faltan', '[]'::jsonb);
end;
$$;

revoke all on function crm.mover_stock(jsonb, text, text) from public, anon, authenticated;
grant execute on function crm.mover_stock(jsonb, text, text) to service_role;
