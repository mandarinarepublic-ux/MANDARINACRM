-- crm_2026_12_15_orquestador
-- ORQUESTADOR IA (docs/superpowers/specs/2026-12-15-orquestador-ia-design.md). Solo aditivo e idempotente.
-- RLS activado sin políticas = solo service_role, igual que el resto de crm.
set lock_timeout = '3s';

-- Qué pieza es cada archivo. Null = sin marcar (opcional). Lista: un mismo archivo puede ser espalda y mangas.
alter table crm.diseno_archivos add column if not exists piezas text[];
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'diseno_archivos_piezas_validas') then
    alter table crm.diseno_archivos add constraint diseno_archivos_piezas_validas
      check (piezas is null or piezas <@ array['frente','espalda','manga','manga_izq','manga_der']);
  end if;
end $$;

-- Medida de cada pieza por talla, en cm. 8, 10, 12 años y 3XL faltan a propósito: sin medida confirmada.
create table if not exists crm.medidas_sublimacion (
  talla           text primary key,
  orden           int not null,
  cuerpo_ancho    numeric not null check (cuerpo_ancho between 5 and 155),
  cuerpo_alto     numeric not null check (cuerpo_alto between 5 and 155),
  manga_ancho     numeric not null check (manga_ancho between 5 and 155),
  manga_alto      numeric not null check (manga_alto between 5 and 155),
  actualizado_por text,
  actualizado_en  timestamptz not null default now()
);
insert into crm.medidas_sublimacion (talla, orden, cuerpo_ancho, cuerpo_alto, manga_ancho, manga_alto) values
  ('3 AÑOS', 30, 39, 42, 33, 35), ('4 AÑOS', 40, 42, 45, 36, 37), ('6 AÑOS', 60, 45, 51, 41, 43),
  ('XS', 200, 56, 63, 48, 56), ('S', 210, 58, 65, 52, 57), ('M', 220, 62, 68, 53, 62),
  ('L', 230, 64, 72, 56, 63), ('XL', 240, 70, 76, 60, 68), ('2XL', 250, 72, 80, 62, 70)
on conflict (talla) do nothing;

create table if not exists crm.orquestador_proyectos (
  id             bigint generated always as identity primary key,
  nombre         text not null,
  fecha          date not null,
  productos      jsonb not null default '[]'::jsonb,
  medidas        jsonb,                              -- copia de las medidas con que se aceptó
  acomodo        jsonb,                              -- null = todavía no se acepta
  cm             numeric,
  mesas_listas   int[] not null default '{}',        -- mesas cuyo PDF ya se guardó
  creado_por     text,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  eliminado      boolean not null default false
);
create index if not exists orquestador_proyectos_recientes on crm.orquestador_proyectos (actualizado_en desc) where not eliminado;

alter table crm.medidas_sublimacion   enable row level security;
alter table crm.orquestador_proyectos enable row level security;
revoke all on crm.medidas_sublimacion, crm.orquestador_proyectos from anon, authenticated;
grant select, insert, update on crm.medidas_sublimacion, crm.orquestador_proyectos to service_role;
