-- La foto que el cliente pasa de su celular a la tablet con un QR. Sin datos de nadie.
-- Los archivos van en R2 (tienda-temporal/<clave>/) y se borran a las 24 horas, igual que la fila.
set lock_timeout = '3s';
create table if not exists crm.fotos_tienda (
  clave text primary key check (clave ~ '^[a-z0-9]{20}$'),
  creada_en timestamptz not null default now(),
  vence_en timestamptz not null,
  archivos jsonb not null default '[]'::jsonb,   -- [{ n, tipo, lista }]
  version int not null default 0                 -- dos fotos a la vez no se pisan
);
create index if not exists fotos_tienda_creada_idx on crm.fotos_tienda (creada_en);
alter table crm.fotos_tienda enable row level security;
revoke all on crm.fotos_tienda from public, anon, authenticated;
grant all on crm.fotos_tienda to service_role;
