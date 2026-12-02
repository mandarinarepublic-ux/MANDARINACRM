-- Biblioteca fase 2: organización por colección / franquicia / categoría (aditivo). Aplicado en prod 2-dic-2026.
alter table crm.disenos
  add column if not exists coleccion text,          -- anime | mandarina | bordados_propios | otras | null (subido desde un pedido)
  add column if not exists franquicia text,         -- One Piece, Naruto, Marvel…
  add column if not exists personaje text,
  add column if not exists categoria text,          -- clientes | colegios | empresas | disenos… (bordados propios) o subcarpeta
  add column if not exists carpeta_origen text,     -- ruta en el disco de donde salió
  add column if not exists etiquetas text[] not null default '{}',
  add column if not exists clave_carga text;        -- identificador estable de la carga masiva (reanudable, sin duplicar)
create unique index if not exists disenos_clave_carga_uq on crm.disenos (clave_carga) where clave_carga is not null;
create index if not exists disenos_coleccion_franquicia_idx on crm.disenos (coleccion, franquicia) where not eliminado;
create index if not exists disenos_etiquetas_idx on crm.disenos using gin (etiquetas);
alter table crm.diseno_archivos
  add column if not exists talla text,              -- 5.8in, 150mm, small…
  add column if not exists ruta_origen text;

-- Conteo por colección y franquicia (filtros de la Biblioteca)
create or replace view crm.biblioteca_franquicias as
select coalesce(coleccion, 'pedidos') as coleccion,
       coalesce(franquicia, 'Sin identificar') as franquicia,
       count(*)::int as n
from crm.disenos
where not eliminado and diseno_base_id is null
group by 1, 2;
revoke all on crm.biblioteca_franquicias from anon, authenticated;
grant select on crm.biblioteca_franquicias to service_role;
