-- Una prenda que iba por cantidad pasa a sticker teniendo pedidos viejos. begin/rollback: no deja nada.
begin;
insert into crm.sucursal (id, nombre, talla, stock, reservado, activo, precio, foto_url) values ('PRUEBA-E', 'Vieja', 'L', 3, 0, true, 35, 'f');
insert into crm.pedidos (pedido_id, unique_id, tienda_id) values ('PRUEBA-E1', -301, 'MANDARINA'), ('PRUEBA-E2', -302, 'MANDARINA');
insert into crm.detalle_pedido (item_id, pedido_id) values ('PRUEBA-E1-1', 'PRUEBA-E1'), ('PRUEBA-E2-1', 'PRUEBA-E2');
do $$
declare s crm.sucursal; r jsonb;
begin
  -- se vendió una por cantidad: queda 2 y 1 «reservada» que nunca baja sola
  perform crm.mover_stock('[{"id":"PRUEBA-E","cantidad":1,"pedido_id":"PRUEBA-E1","item_id":"PRUEBA-E1-1"}]', 'vender', 'v');
  select * into s from crm.sucursal where id = 'PRUEBA-E';
  assert s.stock = 2 and s.reservado = 1, 'por cantidad';

  r := crm.registrar_prenda('{"id":"PRUEBA-E"}', array[910001, 910002], 'jac');
  select * into s from crm.sucursal where id = 'PRUEBA-E';
  assert (r->>'ok')::bool and s.con_sticker and s.stock = 2 and s.reservado = 0 and s.activo, 'ahora manda el conteo';
  assert s.nombre = 'Vieja' and s.precio = 35 and s.foto_url = 'f' and s.talla = 'L', 'foto y datos intactos';

  -- anular, completar o quitarle la prenda al pedido viejo: no falla ni mueve el conteo
  update crm.pedidos set estado_pedido = 'CANCELADO' where pedido_id = 'PRUEBA-E1';
  update crm.detalle_pedido set eliminado = true where item_id = 'PRUEBA-E1-1';
  update crm.pedidos set estado_pedido = 'COMPLETADO' where pedido_id = 'PRUEBA-E2';
  select * into s from crm.sucursal where id = 'PRUEBA-E';
  assert s.stock = 2 and s.reservado = 0, 'el pedido viejo no toca los números';
  -- devolver o despachar a mano esa venta vieja: responde que no, sin inventar stock
  r := crm.mover_stock('[{"id":"PRUEBA-E","cantidad":1,"pedido_id":"PRUEBA-E1"}]', 'cancelar', 'v');
  assert not (r->>'ok')::bool, 'esa venta no tiene número que devolver';
  r := crm.mover_stock('[{"id":"PRUEBA-E","cantidad":1,"pedido_id":"PRUEBA-E1"}]', 'despachar', 'v');
  select * into s from crm.sucursal where id = 'PRUEBA-E';
  assert not (r->>'ok')::bool and s.stock = 2, 'ni que despachar';

  -- la prenda devuelta vuelve con su propio sticker, y desde ahí todo va por número
  perform crm.registrar_prenda('{"id":"PRUEBA-E"}', array[910003], 'jac');
  perform crm.mover_stock('[{"id":"PRUEBA-E","cantidad":1,"pedido_id":"PRUEBA-E2","item_id":"PRUEBA-E2-1"}]', 'vender', 'v');
  select * into s from crm.sucursal where id = 'PRUEBA-E';
  assert s.stock = 2, 'vendida por número';
  update crm.pedidos set estado_pedido = 'CANCELADO' where pedido_id = 'PRUEBA-E2';
  select * into s from crm.sucursal where id = 'PRUEBA-E';
  assert s.stock = 3, 'y al anular vuelve';
end $$;
rollback;
