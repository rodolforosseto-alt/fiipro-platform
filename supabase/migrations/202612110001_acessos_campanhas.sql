-- Visitas que chegam por links de campanha (utm_*), ex.: DMs do ManyChat e link da bio.
-- Não guarda nome, e-mail, IP nem identificador do visitante.
-- Gravação só pelo servidor (POST /api/campanha, chave de serviço); RLS ligado e sem políticas,
-- então a chave pública (anon) não lê nem grava.

create table if not exists public.acessos_campanhas (
    id uuid primary key default gen_random_uuid(),
    created_at timestamp with time zone not null default now(),
    pagina text not null,
    utm_source text,
    utm_medium text,
    utm_campaign text,
    utm_content text,
    fundo text
);

create index if not exists idx_acessos_campanhas_created_at
    on public.acessos_campanhas using btree (created_at desc);

create index if not exists idx_acessos_campanhas_campaign
    on public.acessos_campanhas using btree (utm_campaign);

alter table public.acessos_campanhas enable row level security;
