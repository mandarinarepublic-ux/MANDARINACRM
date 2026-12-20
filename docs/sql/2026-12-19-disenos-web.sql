-- 2026-12-19 · Diseños que el cliente comparte o descarga en «Personaliza».
-- Es la base de contactos del personalizador: quién, qué diseñó y si aceptó ofertas.
set lock_timeout = '3s';

create table if not exists crm.disenos_web (
  id              bigint generated always as identity primary key,
  creado_en       timestamptz not null default now(),
  celular         text        not null,           -- 593XXXXXXXXX, como el inbox
  accion          text        not null,           -- compartir | descargar
  acepta_ofertas  boolean     not null default false,
  prenda          text,
  color           text,
  talla           text,
  total           numeric(10,2),
  disenos         text,
  enlace          text,
  imagen_url      text,
  wa_estado       text        not null default 'PENDIENTE', -- PENDIENTE | ENVIADO | NO_ENVIADO
  wa_via          text,                           -- foto | plantilla
  wa_detalle      text
);

alter table crm.disenos_web enable row level security;
-- sin políticas: solo la service_role (servidor) la usa.
grant select, insert, update on crm.disenos_web to service_role;

create index if not exists disenos_web_celular_idx on crm.disenos_web (celular, creado_en desc);
