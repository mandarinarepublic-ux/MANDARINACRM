-- Lo no pagado no suma; con p_vendedor_extra se suman las de Autoservicio. begin/rollback.
begin;
insert into crm.pedidos (pedido_id, unique_id, tienda_id, vendedor_id, monto_total, tienda_sin_pagar, fecha_pedido) values
  ('PRUEBA-1', -101, 'MANDARINA', 'PRUEBA VENDE', 50, false, '1990-01-10 17:00+00'),
  ('PRUEBA-2', -102, 'MANDARINA', 'PRUEBA TABLET', 20, false, '1990-01-10 17:00+00'),
  ('PRUEBA-3', -103, 'MANDARINA', 'PRUEBA TABLET', 99, true, '1990-01-10 17:00+00'),
  ('PRUEBA-4', -104, 'MANDARINA', 'PRUEBA OTRO', 7, false, '1990-01-10 17:00+00');
do $$
declare a date := '1990-01-01'; b date := '1990-01-31';
begin
  assert (crm.tablero_admin(a, b)->'kpis'->>'monto')::numeric = 77, 'todos menos lo no pagado';
  assert (crm.tablero_admin(a, b, p_vendedor => 'PRUEBA VENDE')->'kpis'->>'monto')::numeric = 50, 'sin extra, igual que antes';
  assert (crm.tablero_admin(a, b, p_vendedor => 'PRUEBA VENDE', p_vendedor_extra => 'PRUEBA TABLET')->'kpis'->>'monto')::numeric = 70, 'con extra';
  assert (crm.tablero_admin(a, b, p_vendedor_extra => 'PRUEBA TABLET')->'kpis'->>'monto')::numeric = 77, 'extra solo no filtra';
  assert (crm.resumen_inicio(p_rol => 'ADMIN', p_filtro_mes => '1990-01')->>'ventasMes')::numeric = 77, 'inicio sin lo no pagado';
  assert (crm.resumen_inicio(p_vendedor => 'PRUEBA TABLET', p_rol => 'VENDEDOR', p_filtro_mes => '1990-01')->>'ventasMes')::numeric = 20, 'el filtro por rol sigue';
end $$;
rollback;
