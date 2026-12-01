-- oficina_negocios_realtime
alter publication supabase_realtime add table public.of_negocios;

-- oficina_h_margen_minimo_80
create or replace view public.of_uso_mes as
 select d.negocio_id, d.depto,
    (d.cupo_n + case when d.extra_mes = to_char(now() at time zone 'Europe/Madrid', 'YYYY-MM') then d.extra_n else 0 end) as cupo_n,
    (d.tokens_mes + case when d.extra_mes = to_char(now() at time zone 'Europe/Madrid', 'YYYY-MM') then d.extra_tokens else 0::bigint end) as tokens_mes,
    coalesce(sum(c.unidades), 0)::integer as unidades_mes,
    coalesce(sum(c.tokens_in + c.tokens_out), 0)::bigint as tokens_usados,
    coalesce(sum(c.tokens_in + c.tokens_out) filter (where c.creado >= date_trunc('day', now())), 0)::bigint as tokens_hoy,
    coalesce(sum(c.coste_usd), 0)::numeric as coste_usd_mes
   from public.of_departamentos d
     left join public.of_consumo c on c.negocio_id = d.negocio_id and c.depto = d.depto and c.creado >= date_trunc('month', now())
  group by d.negocio_id, d.depto, d.cupo_n, d.tokens_mes, d.extra_n, d.extra_tokens, d.extra_mes;

drop function if exists public.of_saldo(uuid, text);

-- oficina_i_redes_doble_y_reparto (versión final de of_presupuesto)
create or replace function public.of_presupuesto(p_negocio uuid, p_depto text)
returns numeric language sql stable security definer set search_path to 'public' as $$
  with n as (select importe_mes, prueba_hasta from public.of_negocios where id = p_negocio),
       pesos as (select coalesce(sum(case when depto = 'redes' then 2 else 1 end), 0) total, count(*) k
                 from public.of_departamentos where negocio_id = p_negocio and activo),
       yo as (select case when p_depto = 'redes' then 2 else 1 end w),
       b as (select coalesce(sum(importe), 0) e, count(*) k from public.of_bolsas
             where negocio_id = p_negocio and depto = p_depto and mes = to_char(now() at time zone 'Europe/Madrid', 'YYYY-MM'))
  select case when coalesce(n.importe_mes, 0) <= 0 or (n.prueba_hasta is not null and n.prueba_hasta > now()) or pesos.k = 0 then null
    else round(
      (n.importe_mes::numeric * yo.w / pesos.total + b.e) * 0.20
      - (n.importe_mes::numeric * 1.06 * 0.015 + 0.25) * yo.w / pesos.total
      - (b.e * 1.06 * 0.015 + 0.25 * b.k), 4) end
  from n, pesos, yo, b;
$$;

create function public.of_saldo(p_negocio uuid, p_depto text)
 returns table(puede boolean, tokens_restantes bigint, tokens_hoy_restantes bigint, pct numeric, coste_eur numeric, presupuesto_eur numeric)
 language sql stable security definer set search_path to 'public' as $$
  with p as (select public.of_presupuesto(p_negocio, p_depto) e)
  select (n.estado = 'activo' and d.activo
          and u.tokens_usados < u.tokens_mes and u.tokens_hoy < u.tokens_mes / 15
          and (p.e is null or u.coste_usd_mes * 0.95 < p.e)) as puede,
         greatest(u.tokens_mes - u.tokens_usados, 0),
         greatest(u.tokens_mes / 15 - u.tokens_hoy, 0),
         round(greatest(u.tokens_usados::numeric / nullif(u.tokens_mes, 0),
                        case when p.e > 0 then u.coste_usd_mes * 0.95 / p.e else 0 end), 3),
         round(u.coste_usd_mes * 0.95, 4), p.e
  from public.of_uso_mes u
  join public.of_departamentos d on d.negocio_id = u.negocio_id and d.depto = u.depto
  join public.of_negocios n on n.id = u.negocio_id
  cross join p
  where u.negocio_id = p_negocio and u.depto = p_depto;
$$;
revoke all on function public.of_saldo(uuid, text) from public, anon, authenticated;
revoke all on function public.of_presupuesto(uuid, text) from public, anon, authenticated;
grant execute on function public.of_saldo(uuid, text) to service_role;
grant execute on function public.of_presupuesto(uuid, text) to service_role;

-- oficina_j_chat_depto_y_crm
alter table public.of_chat add column if not exists depto text;
create index if not exists of_chat_neg_depto on public.of_chat (negocio_id, depto, creado desc);
alter table public.of_conexiones add column if not exists actualizado timestamptz;
alter table public.of_conexiones drop constraint if exists of_conexiones_estado_check;
alter table public.of_conexiones add constraint of_conexiones_estado_check check (estado = any (array['conectada','caducada','error','pendiente']));

-- oficina_k_soporte
create table if not exists public.of_soporte (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  negocio_id uuid not null references public.of_negocios(id) on delete cascade,
  tema text,
  mensaje text not null,
  estado text not null default 'recibido' check (estado in ('recibido','respondido','cerrado')),
  respuesta text
);
create index if not exists of_soporte_neg on public.of_soporte (negocio_id, creado desc);
alter table public.of_soporte enable row level security;

-- oficina_l_conocimiento_ampliado
alter table public.of_conocimiento add column if not exists titulo text, add column if not exists url text, add column if not exists archivo text, add column if not exists texto text, add column if not exists datos jsonb not null default '{}'::jsonb;
alter table public.of_conocimiento drop constraint if exists of_conocimiento_tipo_check;
alter table public.of_conocimiento add constraint of_conocimiento_tipo_check check (tipo = any (array['faq','nota','servicio','equipo','enlace','documento','politica','info']));
alter table public.of_conocimiento drop constraint if exists of_conocimiento_respuesta_check;
alter table public.of_conocimiento add constraint of_conocimiento_respuesta_check check (char_length(respuesta) <= 8000);
alter table public.of_conocimiento add constraint of_conocimiento_texto_check check (texto is null or char_length(texto) <= 60000);

-- of_correos_log
create table if not exists public.of_correos (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  negocio_id uuid references public.of_negocios(id) on delete set null,
  para text not null,
  tipo text not null,
  asunto text,
  estado text not null default 'enviado',
  error text,
  proveedor_id text
);
create index if not exists of_correos_creado_idx on public.of_correos (creado desc);
alter table public.of_correos enable row level security;
