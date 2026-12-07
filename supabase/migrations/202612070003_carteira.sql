-- Carteira simples dos usuários logados: fundo, quantidade de cotas e preço médio, informados à mão.
-- Cada usuário só vê e altera a própria carteira (RLS com auth.uid()).
-- Pode ser aplicada ANTES do merge: só cria a tabela nova, não mexe em nada existente.
-- Excluir a conta (auth.users) apaga a carteira junto (on delete cascade).

create table if not exists public.carteira (
    user_id     uuid          not null references auth.users (id) on delete cascade,
    fundo_id    uuid          not null references public.fundos (id) on delete cascade,
    quantidade  numeric(14,0) not null check (quantidade > 0 and quantidade <= 100000000),
    preco_medio numeric(14,4) not null check (preco_medio >= 0 and preco_medio <= 1000000),
    created_at  timestamptz   not null default now(),
    updated_at  timestamptz   not null default now(),
    primary key (user_id, fundo_id)
);

comment on table public.carteira is 'Posições informadas pelo usuário (quantidade e preço médio). RLS: dono apenas.';

create index if not exists carteira_fundo_id_idx on public.carteira (fundo_id);

alter table public.carteira enable row level security;

drop policy if exists "carteira_select_dono" on public.carteira;
create policy "carteira_select_dono" on public.carteira
    for select to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "carteira_insert_dono" on public.carteira;
create policy "carteira_insert_dono" on public.carteira
    for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "carteira_update_dono" on public.carteira;
create policy "carteira_update_dono" on public.carteira
    for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "carteira_delete_dono" on public.carteira;
create policy "carteira_delete_dono" on public.carteira
    for delete to authenticated
    using ((select auth.uid()) = user_id);

-- updated_at automático e limite de 200 fundos por usuário.
create or replace function public.carteira_antes_gravar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if tg_op = 'INSERT'
       and (select count(*) from public.carteira where user_id = new.user_id) >= 200 then
        raise exception 'Limite de 200 fundos na carteira atingido';
    end if;
    new.updated_at := now();
    return new;
end;
$$;

drop trigger if exists carteira_antes_gravar on public.carteira;
create trigger carteira_antes_gravar
    before insert or update on public.carteira
    for each row execute function public.carteira_antes_gravar();

-- Conferência (rodar depois):
-- select policyname, cmd, roles from pg_policies where schemaname = 'public' and tablename = 'carteira';
