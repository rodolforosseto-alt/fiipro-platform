-- Liquidez dos fundos (fonte: UseBolsaAI, /stocks/{ticker}/quote: volume e traded_amount).
-- Idempotente: pode ser executada mais de uma vez. Aplicar ANTES do merge do PR de rankings.
-- Sem esta migration a rota de cotações continua funcionando, só não grava a liquidez.

alter table public.cotacoes_historico
  add column if not exists volume bigint,
  add column if not exists valor_negociado numeric(18, 2);

alter table public.fundos
  add column if not exists liquidez_media_diaria numeric(18, 2),
  add column if not exists liquidez_dias integer;

comment on column public.cotacoes_historico.volume is 'Quantidade de cotas negociadas no pregão (volume da UseBolsaAI).';
comment on column public.cotacoes_historico.valor_negociado is 'Valor financeiro negociado no pregão, em R$ (traded_amount da UseBolsaAI; se ausente, volume x fechamento).';
comment on column public.fundos.liquidez_media_diaria is 'Média do valor negociado por pregão nos últimos 30 dias (R$). Calculada pela rota de cotações.';
comment on column public.fundos.liquidez_dias is 'Quantos pregões entraram na média de liquidez_media_diaria.';
