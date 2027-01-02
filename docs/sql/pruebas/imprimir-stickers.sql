-- Prueba de la numeración de stickers. begin/rollback: no deja nada.
begin;
create function pg_temp.falla(q text) returns boolean language plpgsql as $$
begin execute q; return false; exception when raise_exception then return true; end $$;
do $$
declare a jsonb; b jsonb; c jsonb; k int;
begin
  delete from crm.sticker_tiras;
  delete from crm.sucursal_unidades;
  a := crm.reservar_stickers(repeat('a', 20), 100, 'jac');
  assert (a->>'desde')::int = 1 and (a->>'hasta')::int = 100, 'la primera tira empieza en 1';
  b := crm.reservar_stickers(repeat('a', 20), 100, 'jac');
  assert b = a and (select count(*) from crm.sticker_tiras) = 1, 'reintentar da los mismos';
  c := crm.reservar_stickers(repeat('b', 20), 3, 'and');
  assert (c->>'desde')::int = 101 and (c->>'hasta')::int = 103, 'la siguiente sigue';

  -- un número escrito a mano sin haberse impreso no sale en la tira
  perform crm.registrar_prenda('{"id":"PRUEBA-T","nombre":"Hoodie"}', array[110], 'jac');
  c := crm.reservar_stickers(repeat('c', 20), 10, 'jac');
  assert (c->>'desde')::int = 111, 'salta el número ya usado, sin partir la tira';
  perform crm.registrar_prenda('{"id":"PRUEBA-T"}', array[9000], 'jac');
  c := crm.reservar_stickers(repeat('d', 20), 10, 'jac');
  assert (c->>'desde')::int = 121, 'un número lejano mal escrito no hace saltar la numeración';

  c := crm.reimprimir_stickers(5, 8, 'jac');
  assert (c->>'desde')::int = 5 and (c->>'hasta')::int = 8 and (select count(*) from crm.sticker_tiras where reimpresa) = 1, 'queda anotada';
  c := crm.reimprimir_stickers(101, 101, 'jac');
  assert pg_temp.falla('select crm.reimprimir_stickers(100, 105, ''j'')'), 'no reimprime lo que nunca salió';
  assert pg_temp.falla('select crm.reimprimir_stickers(121, 131, ''j'')'), 'ni pasado el último';
  c := crm.reservar_stickers(repeat('e', 20), 1, 'jac');
  assert (c->>'desde')::int = 131, 'reimprimir no mueve la numeración';

  for k in 0..1 loop
    assert pg_temp.falla(format('select crm.reservar_stickers(repeat(''f'', 20), %s, ''j'')', k * 501)), 'cantidad inválida';
  end loop;
  assert not has_table_privilege('anon', 'crm.sticker_tiras', 'select')
     and not has_function_privilege('anon', 'crm.reservar_stickers(text,int,text)', 'execute'), 'el público no entra';
end $$;
rollback;
