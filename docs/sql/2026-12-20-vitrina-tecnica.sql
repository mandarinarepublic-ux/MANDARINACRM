-- Vitrina web: cada diseño dice si es para BORDADO o para DTF.
set lock_timeout = '3s';
alter table crm.disenos_vitrina
  add column if not exists tecnica text not null default 'BORDADO' check (tecnica in ('BORDADO','DTF'));
