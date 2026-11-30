-- Versión dental (solo en el proyecto de Supabase de clínicas dentales): modo «la recepción confirma».
-- La petición de cita guarda el motivo administrativo, la propuesta de otra hora y cuándo se confirmó (para el tiempo medio).
alter table public.of_citas add column if not exists motivo text;
alter table public.of_citas add column if not exists propuesta timestamptz;
alter table public.of_citas add column if not exists confirmada_en timestamptz;
alter table public.of_citas drop constraint if exists of_citas_estado_check;
alter table public.of_citas add constraint of_citas_estado_check check (estado in ('pendiente','propuesta','confirmada','cancelada','hecha'));
