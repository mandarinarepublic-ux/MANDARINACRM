-- Prueba del inventario por sticker. begin/rollback: no deja nada.
begin;
insert into crm.sucursal (id, nombre, talla, stock, activo) values ('PRUEBA-V', 'Vieja', 'L', 3, true);
insert into crm.pedidos (pedido_id, unique_id, tienda_id) values ('PRUEBA-P', -201, 'MANDARINA'), ('PRUEBA-Q', -202, 'MANDARINA');
insert into crm.detalle_pedido (item_id, pedido_id) values ('PRUEBA-P-1', 'PRUEBA-P'), ('PRUEBA-P-2', 'PRUEBA-P');

create function pg_temp.est(n int) returns text language sql as $$ select estado from crm.sucursal_unidades where numero = n $$;
create function pg_temp.stk() returns int language sql as $$ select stock from crm.sucursal where id = 'PRUEBA-H' $$;
create function pg_temp.falla(q text) returns boolean language plpgsql as $$
begin execute q; return false; exception when raise_exception then return true; end $$;

do $$
declare r jsonb; s crm.sucursal; n int := 900000;
begin
  r := crm.registrar_prenda('{"id":"PRUEBA-H","nombre":"Hoodie","tienda":"Mandarina","talla":"L","precio":35,"foto_url":"f"}', array[n+1, n+2, n+3], 'jac');
  select * into s from crm.sucursal where id = 'PRUEBA-H';
  assert (r->>'ok')::bool and s.stock = 3 and s.con_sticker and s.activo and s.precio = 35, 'tres números, stock 3';

  r := crm.registrar_prenda('{"id":"PRUEBA-X","nombre":"Otra","tienda":"Mandarina"}', array[n+9, n+2], 'jac');
  assert not (r->>'ok')::bool and r->'repetidos'->0->>'nombre' = 'Hoodie' and (r->'repetidos'->0->>'numero')::int = n+2, 'dice de quién es';
  assert pg_temp.est(n+9) is null and not exists (select 1 from crm.sucursal where id = 'PRUEBA-X'), 'y no guarda nada';
  assert pg_temp.falla(format('select crm.registrar_prenda(''{"id":"PRUEBA-X","nombre":"O"}'', array[%s,%s], ''j'')', n+7, n+7)), 'dos veces el mismo';
  assert pg_temp.falla('select crm.registrar_prenda(''{"id":"PRUEBA-X","nombre":"O"}'', array[0], ''j'')'), 'número 0';
  assert (crm.registrar_prenda('{"id":"PRUEBA-H"}', array[n+4], 'jac')->>'ok')::bool and pg_temp.stk() = 4, 'sumar otra igual';
  assert (select nombre from crm.sucursal where id = 'PRUEBA-H') = 'Hoodie', 'sin pisar sus datos';

  -- vender un número desde Nueva Venta
  r := crm.mover_stock(jsonb_build_array(jsonb_build_object('id', 'PRUEBA-H', 'numeros', jsonb_build_array(n+2), 'pedido_id', 'PRUEBA-P', 'item_id', 'PRUEBA-P-1')), 'vender', 'ven');
  assert (r->>'ok')::bool and pg_temp.est(n+2) = 'VENDIDA' and pg_temp.stk() = 3, 'vendida con su pedido';
  assert exists (select 1 from crm.logs_pedidos where pedido_id = 'PRUEBA-P' and campo = 'STICKER' and valor_despues like '%' || (n+2) || '%'), 'bitácora del pedido';
  r := crm.mover_stock(jsonb_build_array(jsonb_build_object('id', 'PRUEBA-H', 'numeros', jsonb_build_array(n+2))), 'vender', 'ven');
  assert not (r->>'ok')::bool and (r->'faltan'->0->'numeros'->>0)::int = n+2, 'la misma dos veces no';

  -- sin número: la más antigua, sin chocar con la pedida por número
  r := crm.mover_stock(jsonb_build_array(
    jsonb_build_object('id', 'PRUEBA-H', 'cantidad', 1, 'pedido_id', 'PRUEBA-P', 'item_id', 'PRUEBA-P-2'),
    jsonb_build_object('id', 'PRUEBA-H', 'numeros', jsonb_build_array(n+1), 'pedido_id', 'PRUEBA-Q')), 'vender', 'ven');
  assert pg_temp.est(n+1) = 'VENDIDA' and pg_temp.est(n+3) = 'VENDIDA' and pg_temp.est(n+4) = 'DISPONIBLE', 'la más antigua libre';
  assert (select item_id from crm.sucursal_unidades where numero = n+3) = 'PRUEBA-P-2', 'con su prenda';

  -- todo o nada, también mezclada con una sin sticker
  r := crm.mover_stock('[{"id":"PRUEBA-V","cantidad":1},{"id":"PRUEBA-H","cantidad":2}]', 'vender', 'ven');
  assert not (r->>'ok')::bool and r->'faltan'->0->>'hay' = '1' and pg_temp.stk() = 1, 'no alcanza';
  assert (select stock from crm.sucursal where id = 'PRUEBA-V') = 3 and pg_temp.est(n+4) = 'DISPONIBLE', 'ninguna se movió';
  r := crm.mover_stock('[{"id":"PRUEBA-V","cantidad":2}]', 'vender', 'ven');
  assert (r->>'ok')::bool and (select stock from crm.sucursal where id = 'PRUEBA-V') = 1, 'sin sticker, igual que antes';

  -- quitar la prenda y anular el pedido devuelven el número
  update crm.detalle_pedido set eliminado = true where item_id = 'PRUEBA-P-1';
  assert pg_temp.est(n+2) = 'DISPONIBLE' and pg_temp.est(n+3) = 'VENDIDA', 'quitar una prenda';
  update crm.pedidos set estado_pedido = 'CANCELADO' where pedido_id = 'PRUEBA-P';
  assert pg_temp.est(n+3) = 'DISPONIBLE' and pg_temp.est(n+1) = 'VENDIDA' and pg_temp.stk() = 3, 'anular el pedido';
  assert (select pedido_id from crm.sucursal_unidades where numero = n+3) is null, 'queda sin pedido';

  -- el stock no se escribe a mano
  update crm.sucursal set stock = 99, activo = false where id = 'PRUEBA-H';
  assert pg_temp.stk() = 3 and (select activo from crm.sucursal where id = 'PRUEBA-H'), 'sale de contar';

  -- se entregó otra igual
  perform crm.cambiar_unidad(n+1, n+4, 'jac');
  assert pg_temp.est(n+1) = 'DISPONIBLE' and pg_temp.est(n+4) = 'VENDIDA'
     and (select pedido_id from crm.sucursal_unidades where numero = n+4) = 'PRUEBA-Q', 'cambió de número';
  perform crm.registrar_prenda('{"id":"PRUEBA-Z","nombre":"Z","tienda":"Mandarina"}', array[n+50], 'jac');
  assert pg_temp.falla(format('select crm.cambiar_unidad(%s,%s,''j'')', n+4, n+50)), 'otra prenda distinta no';
  assert pg_temp.falla(format('select crm.cambiar_unidad(%s,%s,''j'')', n+1, n+2)), 'la que no está vendida no';

  -- corregir y dar de baja
  perform crm.corregir_numero(n+2, n+20, 'jac');
  assert pg_temp.est(n+2) is null and pg_temp.est(n+20) = 'DISPONIBLE', 'corregido';
  assert pg_temp.falla(format('select crm.corregir_numero(%s,%s,''j'')', n+4, n+21)), 'vendida no se corrige';
  assert pg_temp.falla(format('select crm.corregir_numero(%s,%s,''j'')', n+20, n+1)), 'a uno usado no';
  perform crm.baja_unidad(n+20, 'manchada', 'jac');
  assert pg_temp.est(n+20) = 'BAJA' and pg_temp.stk() = 2, 'de baja';
  assert pg_temp.falla(format('select crm.baja_unidad(%s,'''',''j'')', n+1)), 'sin motivo no';
  assert pg_temp.falla(format('select crm.baja_unidad(%s,''x'',''j'')', n+4)), 'vendida no';
  assert not (crm.registrar_prenda('{"id":"PRUEBA-H"}', array[n+20], 'jac')->>'ok')::bool, 'la de baja no se reutiliza';
  assert pg_temp.falla(format('update crm.sucursal_unidades set estado = ''DISPONIBLE'' where numero = %s', n+20)), 'ni revive';
  assert (select count(*) from crm.sucursal_movimientos where numero = n+4) = 2, 'historial: registrada y vendida';

  -- archivar lo viejo lo esconde, y nada lo reactiva
  update crm.sucursal set archivado_en = now() where id = 'PRUEBA-V';
  update crm.sucursal set activo = true where id = 'PRUEBA-V';
  assert not (select activo from crm.sucursal where id = 'PRUEBA-V'), 'archivada';

  -- la tablet: apartar, anular y pagar
  insert into crm.pedidos (pedido_id, unique_id, tienda_id, estado_pedido, tienda_sin_pagar) values ('PRUEBA-T', -203, 'MANDARINA', 'PENDIENTE_FABRICA', true);
  insert into crm.detalle_pedido (item_id, pedido_id, subtotal, area) values ('PRUEBA-T-1', 'PRUEBA-T', 35, 'ENTREGA EN TIENDA');
  r := crm.crear_venta_tienda(jsonb_build_object('id', 'stickerstickersticke', 'forma', 'TRANSFERENCIA', 'modo_pago', 'TOTAL', 'cliente', '{}'::jsonb,
    'entrega', '{"tipo":"RETIRO"}'::jsonb, 'total_c', 3500, 'esperado_c', 3500, 'compra', jsonb_build_object('lineas', jsonb_build_array(
      jsonb_build_object('origen', 'CATALOGO', 'clave', 'w', 'cantidad', 1),
      jsonb_build_object('origen', 'SUCURSAL', 'clave', 'PRUEBA-H', 'cantidad', 1, 'numeros', jsonb_build_array(n+3))))), 'tablet');
  assert (r->>'ok')::bool and pg_temp.est(n+3) = 'APARTADA', 'apartada';
  assert (select linea from crm.sucursal_unidades where numero = n+3) = 2, 'recuerda su línea en la compra';
  select * into s from crm.sucursal where id = 'PRUEBA-H';
  assert s.stock = 1 and s.reservado = 1, 'apartada cuenta como reservada';
  update crm.sucursal_unidades set pedido_id = 'PRUEBA-T', item_id = 'PRUEBA-T-1' where numero = n+3;
  update crm.ventas_tienda set pedido_id = 'PRUEBA-T' where id = 'stickerstickersticke';
  r := crm.confirmar_venta_tienda('stickerstickersticke', 'TRANSFERENCIA', 35, 'u', 'loop', null, null, null);
  assert (r->>'ok')::bool and r->>'estado' = 'COMPLETADO' and pg_temp.est(n+3) = 'VENDIDA', 'al pagar queda vendida';
  assert (select count(*) from crm.logs_pedidos where pedido_id = 'PRUEBA-T' and campo = 'STICKER') = 1, 'una sola línea en la bitácora';
end $$;
rollback;
