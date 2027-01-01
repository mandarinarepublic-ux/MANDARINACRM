-- Mandi vende en la tienda, tarea 1 (1-ene-2027).
-- El envío va aparte de las prendas: `monto_total` sigue siendo solo prendas
-- (reportes, factura, Meta) y el saldo pasa a ser prendas + envío − pagado.
-- Los pedidos anteriores quedan en 0 y no cambian.
-- `tienda_sin_pagar`: compra de la tablet que todavía no se paga; no sale en las
-- bandejas del taller ni en los tableros.
set lock_timeout = '3s';
alter table crm.pedidos
  add column if not exists valor_envio numeric not null default 0,
  add column if not exists tienda_sin_pagar boolean not null default false;
