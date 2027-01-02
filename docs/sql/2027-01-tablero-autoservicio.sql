-- Mandi vende en la tienda, tarea 6: las compras de la tablet sin pagar no son
-- ventas todavía, y el tablero de quien lleva la caja suma las de Autoservicio.
--
-- Se parte de la definición VIVA (pg_get_functiondef) y se cambian solo estas
-- líneas: copiar aquí las dos funciones enteras podría devolver una versión vieja.
-- Si una línea no está tal cual, se cancela todo.
set lock_timeout = '3s';

create or replace function pg_temp.cambiar(p_def text, p_de text, p_a text) returns text
language plpgsql as $$
begin
  if (length(p_def) - length(replace(p_def, p_de, ''))) / length(p_de) <> 1 then
    raise exception 'No está una sola vez: %', p_de;
  end if;
  return replace(p_def, p_de, p_a);
end $$;

do $mig$
declare v text;
begin
  -- tablero_admin: un parámetro más. Se borra la firma vieja en la misma
  -- transacción: con las dos, PostgREST no sabría cuál llamar.
  v := pg_get_functiondef('crm.tablero_admin(date,date,date,date,date,date,text,text,text,text,text)'::regprocedure);
  v := pg_temp.cambiar(v, 'p_ciudad text DEFAULT NULL::text)', 'p_ciudad text DEFAULT NULL::text, p_vendedor_extra text DEFAULT NULL::text)');
  v := pg_temp.cambiar(v, E'where p.estado_pedido is distinct from \'CANCELADO\'\n', E'where p.estado_pedido is distinct from \'CANCELADO\'\n    and not p.tienda_sin_pagar\n');
  v := pg_temp.cambiar(v, '(p_vendedor is null or b.k_vendedor = p_vendedor) as ok_v',
                          '(p_vendedor is null or b.k_vendedor = p_vendedor or b.k_vendedor = p_vendedor_extra) as ok_v');
  drop function crm.tablero_admin(date,date,date,date,date,date,text,text,text,text,text);
  execute v;

  v := pg_get_functiondef('crm.resumen_inicio(text,text,text,text,text)'::regprocedure);
  v := pg_temp.cambiar(v, E'else true end\n),', E'else true end\n    and not p.tienda_sin_pagar   -- compra de la tablet que aún no es venta\n),');
  execute v;
end $mig$;

revoke all on function crm.tablero_admin(date,date,date,date,date,date,text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function crm.tablero_admin(date,date,date,date,date,date,text,text,text,text,text,text) to service_role;
