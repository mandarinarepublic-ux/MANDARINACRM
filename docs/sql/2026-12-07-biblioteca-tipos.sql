-- Filtro «Tipo de archivo» de la Biblioteca: cuántos diseños tienen cada extensión, por colección.
-- Se alimenta solo de crm.diseno_archivos (lo que se carga). JPEG cuenta como JPG: es el mismo formato.
-- Aditivo. Aplicar ANTES de desplegar el código que la lee.
create or replace view crm.biblioteca_tipos as
select coalesce(d.coleccion, 'pedidos') as coleccion,
       case when a.ext = 'jpeg' then 'jpg' else a.ext end as ext,
       count(distinct d.id)::int as n
from crm.disenos d
join crm.diseno_archivos a on a.diseno_id = d.id and not a.eliminado
where not d.eliminado and d.diseno_base_id is null and a.ext <> ''
group by 1, 2;
revoke all on crm.biblioteca_tipos from anon, authenticated;
grant select on crm.biblioteca_tipos to service_role;
