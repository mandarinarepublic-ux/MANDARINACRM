-- crm_2026_12_02_biblioteca_disenos
-- Biblioteca de diseños, fase 1 (docs/superpowers/plans/2026-12-02-biblioteca-disenos-fase1.md).
-- Solo aditivo e idempotente. RLS activado sin políticas = solo service_role, igual que el resto de crm.
-- Los archivos viven en R2 (bucket crm-disenos) con clave inmutable disenos/<md5>.<ext>: nada se borra
-- de verdad, "borrar" = eliminado = true.

create table if not exists crm.disenos (
  id                    bigint generated always as identity primary key,
  diseno_base_id        bigint references crm.disenos(id),          -- con valor = es una VARIANTE
  nombre                text not null,
  area                  text,
  origen                text not null default 'cliente'
                          check (origen in ('propio','personaje','cliente','marca','tercero')),
  origen_confirmado_por text,                                        -- sin esto no se publica (fase 3)
  origen_confirmado_en  timestamptz,
  archivo_aprobado_id   bigint,                                      -- FK abajo (referencia circular)
  muestra_url           text,
  creado_por            text,
  creado_en             timestamptz not null default now(),
  eliminado             boolean not null default false
);

create table if not exists crm.diseno_archivos (
  id               bigint generated always as identity primary key,
  diseno_id        bigint not null references crm.disenos(id),
  r2_key           text not null,
  nombre_original  text not null,
  ext              text not null,
  bytes            bigint not null,
  md5              text not null unique check (md5 ~ '^[0-9a-f]{32}$'),
  version          int not null default 1,
  estado           text not null default 'sin_aprobar' check (estado in ('sin_aprobar','aprobada')),
  subido_por       text,
  subido_en        timestamptz not null default now(),
  item_id_origen   text,
  eliminado        boolean not null default false
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'disenos_archivo_aprobado_fk') then
    alter table crm.disenos add constraint disenos_archivo_aprobado_fk
      foreign key (archivo_aprobado_id) references crm.diseno_archivos(id);
  end if;
end $$;

-- Un archivo fijado por prenda y ÁREA (una chaqueta ESTAMPADO + BORDADO tiene dos filas).
-- Sin FK a detalle_pedido a propósito: no acoplar el borrado de prendas.
create table if not exists crm.prenda_diseno (
  item_id          text not null,
  area             text not null,
  pedido_id        text not null,
  archivo_id       bigint not null references crm.diseno_archivos(id),
  lleva_cambios    boolean not null default false,
  origen_eleccion  text not null check (origen_eleccion in ('catalogo','vendedor','sugerencia','taller')),
  fijado_por       text,
  fijado_en        timestamptz not null default now(),
  primary key (item_id, area)
);

create table if not exists crm.descargas_diseno (
  id          bigint generated always as identity primary key,
  archivo_id  bigint not null references crm.diseno_archivos(id),
  usuario_id  text not null,
  item_id     text,
  usb         boolean not null default false,
  en          timestamptz not null default now()
);

create index if not exists prenda_diseno_pedido_idx   on crm.prenda_diseno (pedido_id);
create index if not exists prenda_diseno_archivo_idx  on crm.prenda_diseno (archivo_id);
create index if not exists diseno_archivos_diseno_idx on crm.diseno_archivos (diseno_id);
create index if not exists disenos_base_idx           on crm.disenos (diseno_base_id);
create index if not exists descargas_diseno_archivo_idx on crm.descargas_diseno (archivo_id, en desc);
create index if not exists disenos_nombre_trgm        on crm.disenos using gin (nombre extensions.gin_trgm_ops);
create index if not exists diseno_archivos_nombre_trgm on crm.diseno_archivos using gin (nombre_original extensions.gin_trgm_ops);

alter table crm.disenos          enable row level security;
alter table crm.diseno_archivos  enable row level security;
alter table crm.prenda_diseno    enable row level security;
alter table crm.descargas_diseno enable row level security;
