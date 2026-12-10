-- crm_2026_12_09_correos_pedido
-- Hoja de la venta por CORREO al cliente (9-dic-2026). Sale de info@ (Zoho) al
-- guardar el pedido de MANDARINA, igual que la factura.
--
-- Una fila por intento. El candado contra duplicados es el índice único parcial:
-- solo UN envío AUTOMÁTICO vivo (ENVIANDO/ENVIADO) por pedido. Recargar la ficha
-- con ?nuevo=1, dos pestañas o un doble toque chocan contra él. Los reenvíos a
-- mano (automatico = false) no tienen tope: los pide una persona a propósito.
--
-- Solo aditivo e idempotente. RLS sin políticas = solo service_role.

create table if not exists crm.correos_pedido (
  id            bigint generated always as identity primary key,
  pedido_id     text not null,
  tipo          text not null default 'HOJA_VENTA',
  destinatario  text not null,
  estado        text not null default 'ENVIANDO' check (estado in ('ENVIANDO','ENVIADO','ERROR')),
  automatico    boolean not null default true,
  message_id    text,
  error         text,
  usuario       text,
  creado_en     timestamptz not null default now(),
  enviado_en    timestamptz
);

create unique index if not exists correos_pedido_auto_unico
  on crm.correos_pedido (pedido_id, tipo)
  where automatico and estado in ('ENVIANDO','ENVIADO');

create index if not exists correos_pedido_pedido_idx on crm.correos_pedido (pedido_id);

alter table crm.correos_pedido enable row level security;
grant select, insert, update on crm.correos_pedido to service_role;
