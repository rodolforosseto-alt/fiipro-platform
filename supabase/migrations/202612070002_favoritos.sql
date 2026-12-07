-- Favoritos dos usuários logados (login com Google pelo Supabase Auth).
-- Cada usuário só vê, inclui e remove os próprios favoritos (RLS com auth.uid()).
-- Pode ser aplicada ANTES do merge: só cria a tabela nova, não mexe em nada existente.
-- Excluir a conta (auth.users) apaga os favoritos junto (on delete cascade).

create table if not exists public.favoritos (
    user_id    uuid        not null references auth.users (id) on delete cascade,
    fundo_id   uuid        not null references public.fundos (id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (user_id, fundo_id)
);

comment on table public.favoritos is 'Fundos favoritos de cada usuário logado. RLS: dono apenas.';

create index if not exists favoritos_fundo_id_idx on public.favoritos (fundo_id);

alter table public.favoritos enable row level security;

drop policy if exists "favoritos_select_dono" on public.favoritos;
create policy "favoritos_select_dono" on public.favoritos
    for select to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "favoritos_insert_dono" on public.favoritos;
create policy "favoritos_insert_dono" on public.favoritos
    for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "favoritos_delete_dono" on public.favoritos;
create policy "favoritos_delete_dono" on public.favoritos
    for delete to authenticated
    using ((select auth.uid()) = user_id);

-- Limite de 200 favoritos por usuário (evita abuso da tabela no plano gratuito).
create or replace function public.favoritos_limite()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if (select count(*) from public.favoritos where user_id = new.user_id) >= 200 then
        raise exception 'Limite de 200 favoritos atingido';
    end if;
    return new;
end;
$$;

drop trigger if exists favoritos_limite on public.favoritos;
create trigger favoritos_limite
    before insert on public.favoritos
    for each row execute function public.favoritos_limite();

-- Leitura pública para usuários logados. As políticas atuais de leitura de fundos, dividendos e
-- cotações foram criadas no painel; se forem só "to anon", o navegador com login (papel
-- authenticated) deixaria de enxergar os dados. Estas políticas garantem a mesma leitura para
-- quem está logado. Se as atuais já forem "to public", estas apenas repetem a permissão.
drop policy if exists "leitura_autenticados" on public.fundos;
create policy "leitura_autenticados" on public.fundos
    for select to authenticated
    using (true);

drop policy if exists "leitura_autenticados" on public.dividendos;
create policy "leitura_autenticados" on public.dividendos
    for select to authenticated
    using (true);

drop policy if exists "leitura_autenticados" on public.cotacoes_historico;
create policy "leitura_autenticados" on public.cotacoes_historico
    for select to authenticated
    using (true);

-- Conferência (rodar depois):
-- select tablename, policyname, cmd, roles from pg_policies
-- where schemaname = 'public' and tablename in ('fundos', 'dividendos', 'cotacoes_historico', 'favoritos');
