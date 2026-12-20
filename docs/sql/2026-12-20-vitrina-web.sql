-- 2026-12-20 · «Exponer a web»: qué diseños de la biblioteca salen en el personalizador.
-- Lista blanca: sin fila APROBADA aquí, un diseño NUNCA sale del CRM. La web no lee esta
-- tabla ni el CRM: al aprobar se publica una COPIA de la imagen y un índice en Cloudinary.
set lock_timeout = '3s';

create table if not exists crm.disenos_vitrina (
  diseno_id       bigint primary key references crm.disenos(id),
  nombre          text        not null,            -- el que ve el cliente
  categoria       text        not null,
  ancho_cm        numeric(5,1) not null check (ancho_cm > 0 and ancho_cm <= 40),
  alto_cm         numeric(5,1) not null check (alto_cm > 0 and alto_cm <= 40),
  prenda_clara    boolean     not null default false, -- se ve mejor en prenda clara
  imagen_datos    text,                            -- data:image/…;base64 (privada, hasta aprobar)
  imagen_url      text,                            -- o una URL ya subida
  publica_url     text,                            -- la copia pública (solo tras aprobar)
  estado          text        not null default 'CANDIDATO'
                  check (estado in ('CANDIDATO','APROBADO','RETIRADO')),
  propuesto_por   text,
  propuesto_en    timestamptz not null default now(),
  aprobado_por    text,
  aprobado_en     timestamptz,
  check (imagen_datos is not null or imagen_url is not null)
);

alter table crm.disenos_vitrina enable row level security;
-- sin políticas: solo el servidor (service_role).
revoke all on crm.disenos_vitrina from anon, authenticated;
grant select, insert, update on crm.disenos_vitrina to service_role;
