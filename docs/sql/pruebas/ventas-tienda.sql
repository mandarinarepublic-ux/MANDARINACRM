-- Prueba de la venta de la tablet y su confirmación. begin/rollback: no deja nada.
begin;
insert into crm.sucursal (id, nombre, stock, reservado, activo) values ('PRUEBA-S', 'S', 3, 0, true);

create function pg_temp.venta(p_id text, p_forma text, p_entrega text, p_envio numeric, p_mixta boolean, p_modo text default 'TOTAL')
returns jsonb language plpgsql as $$
declare r jsonb; t int := 2000 + case when p_mixta then 3000 else 0 end + (p_envio * 100)::int;
begin
  r := crm.crear_venta_tienda(jsonb_build_object('id', p_id, 'forma', p_forma, 'modo_pago', p_modo,
    'compra', jsonb_build_object('lineas', jsonb_build_array(jsonb_build_object('origen', 'SUCURSAL', 'clave', 'PRUEBA-S', 'cantidad', 1))),
    'cliente', '{}'::jsonb, 'entrega', jsonb_build_object('tipo', p_entrega), 'total_c', t,
    'esperado_c', case p_modo when 'TOTAL' then t else t - 1500 end), 'prueba');
  if not (r->>'ok')::bool then return r; end if;
  insert into crm.pedidos (pedido_id, unique_id, tienda_id, estado_pedido, valor_envio, tienda_sin_pagar)
  values ('PRUEBA-' || p_id, -abs(hashtext(p_id))::bigint, 'MANDARINA', 'PENDIENTE_FABRICA', p_envio, true);
  insert into crm.detalle_pedido (item_id, pedido_id, cantidad, precio_unit, subtotal, area) values (p_id || '-1', 'PRUEBA-' || p_id, 1, 20, 20, 'ENTREGA EN TIENDA');
  if p_mixta then insert into crm.detalle_pedido (item_id, pedido_id, cantidad, precio_unit, subtotal, area) values (p_id || '-2', 'PRUEBA-' || p_id, 1, 30, 30, 'ESTAMPADO'); end if;
  update crm.ventas_tienda set pedido_id = 'PRUEBA-' || p_id where id = p_id;
  return r;
end $$;
create function pg_temp.pagar(p_id text, p_monto numeric) returns jsonb language sql as
$$ select crm.confirmar_venta_tienda(p_id, 'EFECTIVO', p_monto, 'u', 'q', null, null, date '2027-01-08') $$;

do $$
declare r jsonb; r2 jsonb; p crm.pedidos; s crm.sucursal; t1 int;
begin
  -- retiro, todo de hoy
  r := pg_temp.venta('aaaaaaaaaaaaaaaaaaaa', 'EFECTIVO', 'RETIRO', 0, false);
  t1 := (r->'venta'->>'turno')::int;
  assert t1 >= 1, 'efectivo lleva turno';
  select * into s from crm.sucursal where id = 'PRUEBA-S';
  assert s.stock = 2 and s.reservado = 1, 'apartó una';
  r := crm.crear_venta_tienda('{"id":"aaaaaaaaaaaaaaaaaaaa","compra":{"lineas":[{"origen":"SUCURSAL","clave":"PRUEBA-S","cantidad":1}]}}', 'prueba');
  assert (r->>'repetida')::bool and (select stock from crm.sucursal where id = 'PRUEBA-S') = 2, 'repetida no aparta otra vez';

  r := pg_temp.pagar('aaaaaaaaaaaaaaaaaaaa', 19.99);
  assert r->>'motivo' = 'MONTO' and (select tienda_sin_pagar from crm.pedidos where pedido_id = 'PRUEBA-aaaaaaaaaaaaaaaaaaaa'), 'monto menor no cambia nada';
  assert not exists (select 1 from crm.pagos where pedido_id = 'PRUEBA-aaaaaaaaaaaaaaaaaaaa'), 'sin pago';

  r := pg_temp.pagar('aaaaaaaaaaaaaaaaaaaa', 20);
  r2 := pg_temp.pagar('aaaaaaaaaaaaaaaaaaaa', 20);
  assert (r->>'ok')::bool and not (r->>'repetida')::bool and (r2->>'repetida')::bool and r->>'pago_id' = r2->>'pago_id', 'dos veces = un pago';
  assert (select count(*) from crm.pagos where pedido_id = 'PRUEBA-aaaaaaaaaaaaaaaaaaaa') = 1, 'una fila en pagos';
  select * into p from crm.pedidos where pedido_id = 'PRUEBA-aaaaaaaaaaaaaaaaaaaa';
  assert p.estado_pedido = 'COMPLETADO' and not p.tienda_sin_pagar and p.estado_pago = 'PAGADO' and p.monto_pendiente = 0, 'retiro completo';
  assert (p.fecha_entrega_prometida at time zone 'UTC')::date = date '2027-01-08', 'fecha de entrega';
  select * into s from crm.sucursal where id = 'PRUEBA-S';
  assert s.stock = 2 and s.reservado = 0, 'reservado baja al cobrar';

  -- envío, todo de hoy
  r := pg_temp.venta('bbbbbbbbbbbbbbbbbbbb', 'EFECTIVO', 'QUITO', 3, false);
  assert (r->'venta'->>'turno')::int = t1 + 1, 'turno siguiente';
  assert pg_temp.pagar('bbbbbbbbbbbbbbbbbbbb', 23)->>'estado' = 'DESPACHO', 'con envío va a despacho';

  -- mixta con abono: el saldo incluye lo que falta
  perform pg_temp.venta('cccccccccccccccccccc', 'TRANSFERENCIA', 'RESTO', 5, true, 'ABONO');
  assert (select turno from crm.ventas_tienda where id = 'cccccccccccccccccccc') is null, 'transferencia sin turno';
  assert pg_temp.pagar('cccccccccccccccccccc', 40)->>'estado' = 'EN_FABRICA', 'mixta a fábrica';
  select * into p from crm.pedidos where pedido_id = 'PRUEBA-cccccccccccccccccccc';
  assert p.monto_total = 50 and p.monto_pendiente = 15 and p.estado_pago = 'ABONO', 'saldo con envío';

  -- ya no queda stock: no nace la venta
  r := pg_temp.venta('dddddddddddddddddddd', 'EFECTIVO', 'RETIRO', 0, false);
  assert not (r->>'ok')::bool and r->'faltan'->0->>'hay' = '0', 'sin stock';
  assert not exists (select 1 from crm.ventas_tienda where id = 'dddddddddddddddddddd'), 'y no queda venta';

  update crm.sucursal set stock = 5 where id = 'PRUEBA-S';
  perform pg_temp.venta('eeeeeeeeeeeeeeeeeeee', 'EFECTIVO', 'RETIRO', 0, false);
  update crm.ventas_tienda set estado = 'CARRITO' where id = 'eeeeeeeeeeeeeeeeeeee';
  assert pg_temp.pagar('eeeeeeeeeeeeeeeeeeee', 20)->>'motivo' = 'CANCELADA', 'un carrito no se cobra';
  update crm.ventas_tienda set estado = 'ESPERA_PAGO', pedido_id = null where id = 'eeeeeeeeeeeeeeeeeeee';
  assert pg_temp.pagar('eeeeeeeeeeeeeeeeeeee', 20)->>'motivo' = 'SIN_PEDIDO', 'sin pedido';
  assert pg_temp.pagar('zzzzzzzzzzzzzzzzzzzz', 20)->>'motivo' = 'NO_EXISTE', 'no existe';

  -- avisos
  assert crm.reclamar_aviso_tienda('aaaaaaaaaaaaaaaaaaaa', 'telegram'), 'primero';
  assert not crm.reclamar_aviso_tienda('aaaaaaaaaaaaaaaaaaaa', 'telegram'), 'ya se está enviando';
  perform crm.cerrar_aviso_tienda('aaaaaaaaaaaaaaaaaaaa', 'telegram', false, 'x');
  assert crm.reclamar_aviso_tienda('aaaaaaaaaaaaaaaaaaaa', 'telegram'), 'el que falló se repite';
  perform crm.cerrar_aviso_tienda('aaaaaaaaaaaaaaaaaaaa', 'telegram', true, null);
  assert not crm.reclamar_aviso_tienda('aaaaaaaaaaaaaaaaaaaa', 'telegram'), 'el que salió no';
end $$;
rollback;
