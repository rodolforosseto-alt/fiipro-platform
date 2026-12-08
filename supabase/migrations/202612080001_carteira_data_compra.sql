-- Data da primeira compra (opcional) em cada posição da carteira, para somar os dividendos
-- recebidos desde então ("rendimento com dividendos"). Não altera nem apaga dados.
-- Pode ser aplicada ANTES do merge: a coluna nova é opcional e o site atual a ignora.

alter table public.carteira
    add column if not exists data_compra date;

alter table public.carteira
    drop constraint if exists carteira_data_compra_valida;

alter table public.carteira
    add constraint carteira_data_compra_valida
    check (data_compra is null or data_compra >= date '1990-01-01');

comment on column public.carteira.data_compra is
    'Data da primeira compra informada pelo usuário (opcional). Dividendos com data-com a partir dela contam como recebidos.';
