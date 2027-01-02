-- La clave con la que el Loop del inbox confirma las compras de la tienda.
-- Solo el sha256: la clave vive en la VPS. Para apagarla: update … set activa = false.
set lock_timeout = '3s';
create table if not exists crm.tienda_claves (
  nombre text primary key,
  sha256 text not null unique check (sha256 ~ '^[0-9a-f]{64}$'),
  activa boolean not null default true,
  creada_en timestamptz not null default now()
);
alter table crm.tienda_claves enable row level security;
revoke all on crm.tienda_claves from public, anon, authenticated;
grant all on crm.tienda_claves to service_role;
