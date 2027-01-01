-- Prueba de crm.mover_stock. Todo dentro de begin/rollback: no deja nada.
begin;
insert into crm.sucursal (id, nombre, stock, reservado, activo) values
  ('PRUEBA-A', 'A', 1, 0, true), ('PRUEBA-B', 'B', 0, 0, false), ('PRUEBA-C', 'C', 5, 0, true);
do $$
declare r jsonb; s crm.sucursal;
begin
  r := crm.mover_stock('[{"id":"PRUEBA-A","cantidad":1}]', 'vender', 'prueba');
  select * into s from crm.sucursal where id = 'PRUEBA-A';
  assert (r->>'ok')::bool and s.stock = 0 and s.reservado = 1 and not s.activo, 'vender la última';

  r := crm.mover_stock('[{"id":"PRUEBA-A","cantidad":1}]', 'vender', 'prueba');
  assert not (r->>'ok')::bool and r->'faltan'->0->>'hay' = '0', 'sin stock no se vende';

  r := crm.mover_stock('[{"id":"PRUEBA-C","cantidad":2},{"id":"PRUEBA-B","cantidad":1}]', 'vender', 'prueba');
  assert not (r->>'ok')::bool and (select stock from crm.sucursal where id = 'PRUEBA-C') = 5, 'todo o nada';

  r := crm.mover_stock('[{"id":"PRUEBA-C","cantidad":3},{"id":"PRUEBA-C","cantidad":3}]', 'vender', 'prueba');
  assert not (r->>'ok')::bool, 'la misma prenda en dos líneas se suma';

  perform crm.mover_stock('[{"id":"PRUEBA-A","cantidad":1}]', 'cancelar', 'prueba');
  select * into s from crm.sucursal where id = 'PRUEBA-A';
  assert s.stock = 1 and s.reservado = 0 and s.activo, 'cancelar devuelve y reactiva';

  perform crm.mover_stock('[{"id":"PRUEBA-A","cantidad":4}]', 'despachar', 'prueba');
  assert (select reservado from crm.sucursal where id = 'PRUEBA-A') = 0, 'reservado nunca bajo cero';

  assert not (crm.mover_stock('[{"id":"PRUEBA-NO","cantidad":1}]', 'cancelar', 'prueba')->>'ok')::bool, 'no existe';
  begin perform crm.mover_stock('[{"id":"PRUEBA-A","cantidad":0}]', 'vender', 'x'); assert false, 'cantidad 0 pasó';
  exception when raise_exception then null; end;
  begin perform crm.mover_stock('[{"id":"PRUEBA-A","cantidad":1}]', 'regalar', 'x'); assert false, 'acción rara pasó';
  exception when raise_exception then null; end;
end $$;
rollback;
