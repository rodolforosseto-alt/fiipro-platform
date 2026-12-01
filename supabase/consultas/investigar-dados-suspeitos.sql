-- Consultas SÓ DE LEITURA para investigar os dados suspeitos (diagnóstico de 30/11/2026).
-- Rodar uma de cada vez no SQL Editor do Supabase. Nenhuma altera ou apaga dados.

-- 1) HGLG11: de onde vem a mínima de R$ 70,00? Lista as cotações mais baixas dos últimos 13 meses.
select c.data, c.valor, c.created_at
from cotacoes_historico c
join fundos f on f.id = c.fundo_id
where f.ticker = 'HGLG11'
  and c.data >= current_date - interval '13 months'
order by c.valor asc
limit 10;

-- 2) Saltos de mais de 40% entre cotações seguidas, em todos os fundos ativos (últimos 13 meses).
--    Um ponto isolado indica dado errado; um salto que se mantém indica grupamento ou desdobramento.
with serie as (
  select f.ticker, c.data, c.valor,
         lag(c.valor) over (partition by c.fundo_id order by c.data) as anterior,
         lag(c.data)  over (partition by c.fundo_id order by c.data) as data_anterior
  from cotacoes_historico c
  join fundos f on f.id = c.fundo_id
  where f.ativo and c.data >= current_date - interval '13 months'
)
select ticker, data_anterior, anterior, data, valor,
       round(((valor / anterior) - 1) * 100, 1) as variacao_pct
from serie
where anterior > 0 and abs(valor / anterior - 1) > 0.4
order by ticker, data;

-- 3) CACR11: dividendos dos últimos 15 meses ao lado da cotação do dia do pagamento.
--    Se o dividendo antigo for ~10x o recente e a cotação ~10x menor, houve evento não ajustado.
select d.data_corte, d.data_pagamento, d.valor as dividendo,
       (select c.valor from cotacoes_historico c
         where c.fundo_id = d.fundo_id and c.data <= d.data_pagamento
         order by c.data desc limit 1) as cotacao_no_pagamento
from dividendos d
join fundos f on f.id = d.fundo_id
where f.ticker = 'CACR11'
  and d.data_pagamento >= current_date - interval '15 months'
order by d.data_pagamento;

-- 4) Fundos ativos que o site passa a marcar como "fora do comum" (mesma regra de src/lib/fund-calcs.ts).
select ticker, nome, dy_12m, pvp, numero_cotistas
from fundos
where ativo
  and (dy_12m > 25 or (pvp > 0 and pvp < 0.3))
order by numero_cotistas desc nulls last;
