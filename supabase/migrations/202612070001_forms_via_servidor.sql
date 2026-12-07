-- Formulários de contato e sugestão passam a gravar pelo servidor (server action com a chave de
-- serviço, que valida e limita os envios). A chave pública (anon) deixa de poder inserir em
-- public.contacts e public.feedbacks, para que ninguém contorne o limite chamando o Supabase direto.
--
-- APLICAR SÓ DEPOIS que a versão com os formulários novos estiver em produção (merge do PR da
-- fase 2). Antes disso, os formulários antigos do site ainda usam a chave pública e parariam.
--
-- Não apaga dados. Remove apenas políticas de INSERT para anon/public nessas duas tabelas
-- (os nomes das políticas foram criados fora das migrations, por isso a busca em pg_policies).
-- acessos_fundos continua com insert público (contagem de visitas).

do $$
declare
    pol record;
begin
    for pol in
        select tablename, policyname
        from pg_policies
        where schemaname = 'public'
          and tablename in ('contacts', 'feedbacks')
          and cmd in ('INSERT', 'ALL')
          and (roles && array['anon', 'public']::name[])
    loop
        execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);
        raise notice 'Removida a política "%" de public.%', pol.policyname, pol.tablename;
    end loop;
end $$;

-- RLS continua ligado: sem políticas, só a chave de serviço grava e lê.
alter table public.contacts enable row level security;
alter table public.feedbacks enable row level security;

-- Conferência (rodar depois): não deve listar nada para contacts/feedbacks.
-- select tablename, policyname, cmd, roles from pg_policies
-- where schemaname = 'public' and tablename in ('contacts', 'feedbacks');
