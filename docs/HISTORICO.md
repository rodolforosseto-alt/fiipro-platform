# FiiPro — histórico técnico e estado atual

Documento de continuidade do projeto. Atualizado em 28/11/2026. Regras estáveis de trabalho ficam no `CLAUDE.md`; aqui ficam o estado, as decisões e os próximos passos. Nunca registrar valores de segredos neste arquivo.

## 1. Estado atual (28/11/2026)

| Componente | Estado | Observação |
| --- | --- | --- |
| UseBolsaAI — cotações | Em produção | Cron terça a sábado às 06:30 (Brasília). Execuções de 25/11 a 28/11 confirmadas; a de 28/11 já com 263 fundos. |
| UseBolsaAI — dividendos | Em produção | Cron diário às 06:00 (Brasília). Execução de 28/11 (263 fundos): `concluido`, `Revisão: 0`, `Órfãos: 0`. |
| Auditoria (`public.importacoes`) | Validada | `duracao_ms` e métricas registradas; cotações registram `tradeDates`; dividendos registram `A definir` e `Órfãos`. |
| Base de dividendos | Limpa | 100% UseBolsaAI; 39 duplicados do Fundamentus removidos em 26/11. |
| Admin (`/admin/dashboard`) | Protegido | Sessão assinada (8 h) e consultas no servidor com chave de serviço. |
| RLS (Supabase) | Aplicado | Anon só lê `fundos`, `dividendos`, `cotacoes_historico` e só insere `feedbacks`, `contacts`, `acessos_fundos`; `importacoes` sem políticas. |
| Indicadores dos fundos | Em produção | Migration `202611270001` aplicada, rota `/api/cron/indicadores` (diária 06:45), flag `ativo` no admin e dividendos sem arredondar (PR #7). Primeira execução automática em 28/11: 263 de 263, 0 erros. |
| Cobertura de fundos | 400 cadastrados, 263 ativos | 278 fundos novos cadastrados em 27/11 (141 ativos, 137 desativados por ter menos de 1.000 cotistas ou sem informação). |
| Domínio | Em produção | `fiipro.com.br` (Registro.br, DNS do Registro.br) apontando para a Vercel; ativo em 26/11. `www.fiipro.com.br` redireciona (308) para o domínio principal desde 27/11. |
| Vercel Production | Ready | Último deploy: merge do PR #9. |
| Vercel Schedules | Não migrado | Ainda em beta; ver decisões. |

## 2. Repositório e histórico de mudanças

Repositório: https://github.com/rodolforosseto-alt/fiipro-platform

| Quando | Mudança | Referência |
| --- | --- | --- |
| 23/11 | Integração inicial UseBolsaAI (dividendos e cotações) | PR #2, merge `9e0b05a` |
| 24/11 | Cron de cotações passa para a manhã seguinte (`30 9 * * 2-6`) e auditoria registra `tradeDates` | PR #4, merge `2551c1f` |
| 25/11 | Cron de dividendos passa para diário (`0 9 * * *`) | commit direto na `main`, `8849dfa` |
| 25/11 | Dividendos: "pagamento a definir" tratado à parte e relatório de registros órfãos (sem apagar) | PR #5, merge `c8e1930` |
| 26/11 | Documentação da tabela `acessos_fundos` (migration idempotente) | commit `48b8d3c` |
| 26/11 | Remoção dos workflows antigos do GitHub Actions (Fundamentus/B3) | commit `1ea9460` |
| 26/11 | Admin seguro: sessão assinada, consultas no servidor, remoção da importação CSV | PR #6, merge `64f1619` |

## 3. Integração UseBolsaAI

- Base: `https://api.usebolsai.com/api/v1`, autenticação por cabeçalho `X-API-Key`.
- `GET /api/cron/dividendos` consulta `/fiis/{ticker}/distributions?years=2`; `GET /api/cron/cotacoes` consulta `/stocks/{ticker}/quote`.
- As duas rotas exigem `Authorization: Bearer <CRON_SECRET>`. Runtime Node.js, `maxDuration` 60 s, concorrência de 8 fundos.
- O provedor coleta à noite, em dias úteis e aos sábados, em ciclos diários. Um dividendo anunciado durante o dia aparece na manhã seguinte; o fechamento de um pregão também.
- Retificações: a API substitui o registro antigo. A data-com pode mudar, então não serve como chave fixa. O provedor recomenda substituir os pagamentos recentes a cada sincronização e sugere `years=1` para consultas diárias.
- `9999-12-31` em `payment_date` é o padrão da B3 para "a definir".
- O `dividend_yield_ttm` devolvido pela API soma dividendos declarados e ainda não pagos; não usar como DY real.

## 4. Linha do tempo

- **20/11**: importação anterior em `importacoes` (120 novos, 120 atualizados, 2 duplicados). 20/11 foi feriado (B3 fechada); o último pregão na base é 19/11.
- **23/11**: merge do PR #2. Testes manuais em Preview: dividendos com 122 fundos (121 OK, CARE11 sem cobertura, dois eventos HAAA11 sem data) e cotações com 122 fundos e zero falhas. À noite, o cron das 20:30 rodou sem erros, mas a API ainda não entregava o fechamento do dia (122 fundos "sem alteração"). Fechamento de 23/11 importado manualmente depois.
- **24/11**: diagnóstico confirmou que a API passa a entregar o fechamento só durante a noite/madrugada; cron movido para a manhã seguinte (PR #4).
- **25/11**: execução das 06:30 confirmada (cotações do dia anterior gravadas). Cron de dividendos passou a diário. Respostas do suporte da UseBolsaAI esclareceram o ciclo de atualização, as retificações e o significado de `9999-12-31`. PR #5 tratou o "a definir" e adicionou o relatório de órfãos.
- **26/11**: primeiras execuções automáticas em produção confirmadas (dividendos 06:06, cotações 06:36). Dividendos: `A definir: 2`, `Órfãos: 0`, mas `Revisão: 39` (eram 2 em 23/11). Causa provável: um workflow antigo do GitHub Actions (Fundamentus) ainda rodava todo dia e gravava valores arredondados (ex.: MXRF11 0,10 contra 0,095 da UseBolsaAI); como o valor faz parte da chave única, as duas linhas coexistiam. Os workflows foram desativados pelo usuário e removidos do repositório. Limpeza dos 39 duplicados feita ainda em 26/11, com autorização: removidas as linhas do Fundamentus que tinham equivalente da UseBolsaAI; MXRF11 ficou com uma linha e a base ficou 100% UseBolsaAI.
- **26/11 (segurança do admin)**: a tela de importação por CSV (`/admin/importar`) e os serviços dela foram removidos (a importação manual deixou de ser usada). O admin passou a ler os dados no servidor com a chave de serviço, depois de validar a sessão, e o cookie fixo `fiipro_admin=true` foi substituído por um token assinado com validade de 8 h. Depois de validar o admin em produção, as políticas de RLS foram restringidas (removidas as escritas públicas em `fundos`, `dividendos`, `cotacoes_historico` e todas as políticas de `importacoes`, além da leitura pública de `feedbacks` e `acessos_fundos`). Estado conferido pela listagem de `pg_policies`.
- **26/11 (domínio)**: `fiipro.com.br` registrado no Registro.br e adicionado na Vercel com um registro `A` na raiz (valor indicado pela própria Vercel). A zona demorou para ser publicada (servidores do domínio "em transição" no Registro.br); o site passou a abrir no mesmo dia. O `www` foi configurado em 27/11: adicionado na Vercel com redirecionamento 308 para `fiipro.com.br` e `CNAME` `www` criado no Registro.br com o valor indicado pela Vercel.
- **27/11**: execuções de produção confirmam o resultado da limpeza. Dividendos (06:06): 122 fundos, 121 consultas OK, 0 falhas técnicas, 1 sem cobertura (CARE11), 1434 iguais, `Revisão: 0`, `A definir: 2`, `Órfãos: 0`, `concluido`. Cotações (06:36): 122 fundos, 119 gravados com data de pregão 26/11, 1 com 25/11 e 3 sem alteração (2 com data de pregão 05/11, ou seja, sem negociação recente), `concluido`.

- **27/11 (indicadores, em PR)**: análise da tabela `fundos` mostrou que `ultimo_dividendo` e `dy_mensal` vinham só da carga manual (nenhuma rota os atualizava; 107 de 121 fundos com `dy_mensal` inconsistente com cotação e dividendo), `patrimonio`/`numero_cotistas` preenchidos só no MXRF11 (valores manuais errados: API informa 1,6 mi de cotistas e R$ 5,2 bi) e `gestor`/`descricao` parciais. A resposta real do `/fiis/MXRF11` confirmou que a API não traz último dividendo nem DY mensal e que o `segment` dela é pouco confiável. Decisão do usuário: DY de 12 meses calculado pelo banco (só pagos); P/VP, patrimônio, cotistas e tipo vêm da API; dividendos exibidos sem arredondar; flag `ativo` com botão no admin.

- **27/11 (indicadores em produção)**: PR #7 mergeado (`03bdc08`) após a migration. Primeira execução manual em produção: 122 fundos, 122 com indicadores, 0 erros, 13 s. Conferido no banco: MXRF11 com último dividendo 0,095, DY mensal 1,09% e DY 12m 13,69% (igual ao TTM da API); HAAA11 com DY 12m de 1,00% (só pagos). O CARE11 passou a receber indicadores (API respondeu no `/fiis/{ticker}`) mas segue sem dividendos no banco.
- **27/11 (fundos novos, em PR)**: a lista `/fiis/` da API traz 401 FIIs (sem paginação) com nomes brutos da CVM e `segment` inconsistente. Nova rota `/api/cron/fundos` (prévia por padrão; grava só com `?confirmar=1`), `maxDuration` das rotas subiu para 300 s (limite do Hobby) e o `segmento` vazio passa a ser preenchido com o tipo do fundo. Passo a passo para trazer os fundos: rodar a prévia, conferir nomes, rodar com `?confirmar=1`, depois executar manualmente dividendos, cotações e indicadores.
- **27/11 (prévia dos fundos novos)**: a prévia em produção deu 278 fundos novos, 1 ticker inválido (SPG211, fora do padrão de 4 letras + 2 números; não cadastrado) e nenhum cadastrado ausente da API. Muitos fundos têm poucos cotistas (29 com menos de 100, 102 com menos de 500, 135 com menos de 1.000). O limpador de nomes foi melhorado (sobras como "DE" no começo, "Resp Ltda", siglas) e a rota ganhou `minCotistas` para cadastrar os pequenos já desativados.

- **27/11 (fundos novos em produção)**: PR #8 (`0a3f200`) e PR #9 (`69e8c41`, limpador de nomes melhorado e `minCotistas`) mergeados. Prévia com `minCotistas=1000`: 278 novos, 141 ativos e 137 desativados. Cadastro gravado (`?confirmar=1&minCotistas=1000`, 278 inseridos em 2,3 s). Execuções manuais em seguida, todas sem falha técnica: dividendos (263 fundos, 253 consultas OK, 10 sem cobertura, 1.396 dividendos novos, 43 s), cotações (263 de 263, 141 novas, 22 s) e indicadores (263 de 263, 17 s). Os 10 sem cobertura em dividendos são CARE11 (já decidido) e 9 fundos novos (BSLT11, CTXT11, EGDB11, FIVN11, GCDL11, HOMS11, TRUE11, VPPR11, VVCO11), que têm cotação e indicadores. Conferência no banco: 243 dos 263 ativos completos; 3 sem segmento (CCME11, KNPR11, VIUR11, pois a API não informou o tipo) e 17 sem DY de 12 meses.
- **28/11 (primeira rodada automática com 263 fundos)**: dividendos 06:06 (15 s, 0 novos, 2.826 iguais, `A definir: 3`), cotações 06:36 (25 s, 244 cotações novas do pregão de 27/11, 19 sem mudança), indicadores 07:42 (20 s, 263 de 263). Todas `concluido`, 0 erros. A contagem de dividendos caiu de 2.830 para 2.826, provavelmente porque a janela de 12 meses avançou (suposição, não verificada no banco).

- **28/11 (layout claro, em PR)**: o usuário escolheu a direção clara entre duas propostas de mockup (escura e clara), baseadas no banner do canal (preto, branco e verde, fonte condensada em maiúsculas). Fase 1 aplicada em código, só com dados que já existem: tema (verde `#3f6b10` como cor da marca, tokens `brand`, `ink`, `muted`, `line`, `surface`), fontes Bebas Neue e Roboto, cabeçalho e rodapé novos (com aviso de que o conteúdo não é recomendação), home nova (busca, faixa com o total de fundos ativos, rankings de maiores DY de 12 meses e menores P/VP só com fundos de mais de 10 mil cotistas, próximos dividendos, chamada para o canal), cards de fundo e cabeçalho da página do fundo no novo visual. Números em reais e percentuais passaram a usar pt-BR (vírgula). O botão "Entrar" (sem função) saiu do cabeçalho e o bloco "Como funciona" da home, que exibia reticências no lugar dos passos, foi corrigido.

- **01/12 (confiabilidade dos dados, em PR)**: diagnóstico de 30/11 encontrou números errados na página do fundo. Retorno total de 12 meses do HGLG11 em 124,79% com a cota caindo 5,39%: a conta usava a primeira cotação da janela, e há uma cotação de R$ 70,00 fora da curva no histórico. Resumo de dividendos ("Pagamentos 12 meses", média) contava só os 10 últimos registros (`getLatestDividendosByFundo` com `.limit(10)`). CACR11 com DY 12m de 82% e P/VP 0,11 liderava os dois rankings da home (suposição: grupamento ou desdobramento não ajustado; a confirmar com `supabase/consultas/investigar-dados-suspeitos.sql`). Composição da carteira somando mais de 100% (HGLG11 103,86%). Correção: cálculos concentrados em `src/lib/fund-calcs.ts` com testes (`npm test`); a página do fundo busca todos os dividendos e filtra por data (mesma regra do `dy_12m`); cotações isoladas com salto acima de 40% são descartadas; o retorno total e a variação mostram "--" com explicação quando o histórico não cobre 12 meses ou a cotação muda de patamar; "Maior/Menor 12 meses" passa a usar só 12 meses; composição acima de 100,5% é reescalada com aviso; fundos com DY 12m acima de 25% ou P/VP abaixo de 0,30 ganham aviso na página, saem dos rankings da home e aparecem na seção "Dados para revisar" do admin.

- **01/12 (rankings completos e liquidez, em PR)**: a partir de referência do Investidor10 trazida pelo usuário. Home com quatro rankings (maiores DY, menores P/VP, maiores patrimônios, maior liquidez), top 5 cada, com botão "Ver ranking completo" para a nova página `/rankings?por=dy|pvp|patrimonio|liquidez` (lista completa, fundos fora do comum com selo). Na home, DY e P/VP mantêm o corte de 10 mil cotistas e tiram os fora do comum; patrimônio e liquidez não. Liquidez: migration `202612010001` (colunas `volume` e `valor_negociado` em `cotacoes_historico`; `liquidez_media_diaria` e `liquidez_dias` em `fundos`); a rota de cotações grava `volume` e `traded_amount` da API (ou volume × fechamento, se ausente) e calcula a média dos últimos 30 dias. Sem a migration, a rota detecta a ausência das colunas e segue como antes. Suposição a validar: `traded_amount` é o valor financeiro em R$.

- **01/12 (limpeza de cotações de teste)**: PRs #11 e #12 mergeados (`a66250a`, `3b29839`) e migration `202612010001` aplicada pelo usuário. Verificado em produção que o HGLG11 tinha cotações sintéticas de 01/12/2025 a 08/05/2026 (70,10 a 70,90 em ciclo, inclusive em fins de semana), origem da "mínima de R$ 70". Consulta do usuário: só 6 fundos tinham registros antes de 24/08/2026 (KNCR11, MXRF11, XPLG11, KNRI11, HGLG11: 416 cada; CPTS11: 250), todos até 08/05/2026 e com 70 registros em fins de semana. Com autorização e execução do próprio usuário, removidos os registros de `cotacoes_historico` com `data < '2026-08-24'` (2.330 linhas). Histórico real passou a começar em 24/08/2026.
- **01/12 (histórico de cotações, em PR)**: o usuário tem o plano Pro da UseBolsaAI (10.000 requisições/dia), que libera `/stocks/{ticker}/history` (fechamento, volume e `traded_amount`; a documentação confirma `traded_amount` em R$). Nova rota manual `/api/cron/cotacoes-historico` para carregar 12 meses de todos os fundos ativos (uma requisição por fundo) e recalcular a liquidez.
- **01/12 (carga do histórico em produção)**: PR #13 mergeado. Carga rodada pelo usuário: 263 fundos, 63.914 pregões, 0 erros, histórico desde 21/11/2025. `traded_amount` confirmado em R$. Sugerido desativar KNPR11 e REME11 (pararam de negociar) e conferir a liquidez do CPOF11.
- **02/12 (próximos dividendos, em PR)**: a seção "Próximos dividendos" da home passou a usar a tabela no estilo da página `/rankings` (fundo, data-com, pagamento e valor por cota), mostra os 8 mais próximos e tem o botão "Ver todos os N próximos dividendos" para expandir a lista completa (um pagamento por fundo, o mais próximo). Fundos desativados deixaram de aparecer na seção. A data de pagamento passou a ser formatada sem fuso (`formatDateBR`); antes, `new Date('AAAA-MM-DD')` podia mostrar o dia anterior no horário de Brasília.

- **04/12 (calculadora bola de neve com prazo, em PR)**: além das cotas atuais, a calculadora (`/calculadora?fundo=XXXX11`) pede o aporte mensal e projeta em quanto tempo os dividendos de um mês passam a comprar ao menos uma cota (meta = arredondar para cima cotação ÷ dividendo). Opção de reinvestir os dividendos (ligada por padrão) e comparação com a opção oposta; prazo por extenso e mês estimado, total aportado, dividendos recebidos, gráfico da renda mensal contra o preço da cota e tabela ano a ano. Preço e dividendo vêm preenchidos com a cotação e o último dividendo do fundo e podem ser alterados. Modelo simplificado e explicado na página: preço e dividendo constantes, só cotas inteiras (o troco passa para o mês seguinte), sem impostos, taxas ou valorização, limite de 50 anos. Cálculo puro em `src/lib/bola-de-neve.ts`, com testes em `tests/bola-de-neve.test.ts`.
- **07/12 (fase 2 "ser encontrado", em produção)**: PR #16 mergeado (`754618c`) depois de validado pelo usuário no preview; migration `202612070001` aplicada pelo usuário e contato testado em produção (OK). Cadastro no Google Search Console iniciado (verificação do domínio por registro TXT no Registro.br). título e descrição próprios por página e por fundo (ex.: "HGLG11: cotação, dividendos e DY | FIIPro", descrição com cotação, último dividendo, DY 12m e P/VP), canonical por página, `metadataBase` em `fiipro.com.br`, Open Graph com imagem gerada por fundo (ticker, nome, cotação, último dividendo, DY e P/VP) e imagem padrão do site, `sitemap.xml` (páginas fixas + fundos ativos) e `robots.txt` (bloqueia `/admin` e `/api/`), JSON-LD de WebSite e Organization na home, `<main>` duplicado removido das páginas. Cache: home, lista de fundos e página do fundo com `revalidate = 3600`; o registro de acesso saiu da renderização e passou a ser feito pelo navegador (`POST /api/acesso`), para a página poder ficar em cache sem perder a contagem. Páginas `/privacidade` e `/termos` (contato LGPD: rodolforosseto@yahoo.com.br; guarda de mensagens: até 12 meses) com links no rodapé e nos formulários. Formulários de contato e sugestão passaram a gravar por server action com a chave de serviço: validação de tamanho e e-mail, campo escondido e tempo mínimo contra robôs, limite de 3 envios por e-mail e 50 por tabela por hora. Migration `202612070001_forms_via_servidor.sql` remove o insert anônimo em `contacts` e `feedbacks` (aplicar só depois do merge). Testes em `tests/form-guard.test.ts`.
- **07/12 (fase 3, parte 1: indicadores explicados e lista de fundos, em produção)**: PR #17 mergeado (`bb583c5`) depois de validado pelo usuário no preview. "O que é isso?" em cada indicador da página do fundo (cotação, dividendo, DY mensal e 12 meses, P/VP, VP por cota, vacância, inadimplência, percentual locado, imóveis, retorno total, variação), com textos centralizados em `src/lib/glossario.ts` (base do futuro glossário) e nota quando o número foge do comum (referências educativas em `REFERENCIAS`: DY 12m acima de 15%, P/VP abaixo de 0,8 ou acima de 1,2, vacância acima de 15%, inadimplência acima de 5%; mais brandas que os alertas de dado suspeito). Bloco "Em resumo" no topo da página do fundo, montado só com dados do banco (`src/lib/resumo-fundo.ts`: segmento, imóveis e área alugada, dividendos de 12 meses e DY, número mágico, desconto ou ágio sobre o patrimônio, cotistas), com link para a calculadora. Lista de fundos: busca e filtro feitos no navegador (sem nova consulta ao Supabase, busca sem acento), segmentos montados a partir dos dados com a quantidade de fundos, ordenação (cotistas, ticker, DY, P/VP, liquidez, patrimônio, cotação), modo tabela com cabeçalho clicável (visão lembrada no navegador) e "Mostrar mais" de 60 em 60. Testes em `tests/resumo-fundo.test.ts` e `tests/lista-fundos.test.ts`.

## 5. Casos especiais

- **CARE11**: mantido no cadastro por decisão do usuário. A UseBolsaAI retorna 404; classificado como `unavailable` (`TICKER_NAO_COBERTO_PELA_USEBOLSAI`), não como falha.
- **HAAA11**: o fundo suspendeu o pagamento de dividendos (pode segurar por até 6 meses). A API traz dois eventos "a definir": R$ 0,88 (data-com 30/06/2026) e R$ 1,39 (data-com 30/12/2025). O último pagamento foi em 14/07/2026 (R$ 0,08). Classificados como `PAGAMENTO_A_DEFINIR`; não são gravados sem data e entram sozinhos quando a B3 definir.
- **Divergência conhecida (HAAA11)**: o Investidor10 mostra data-com 30/12/2025 paga em 15/01/2026 (R$ 0,08), que não vem na API. Se essa linha existir no banco, aparecerá como órfã.
- **BTCI11 e VINO11**: havia conflito entre registros UseBolsaAI e Fundamentus. A UseBolsaAI é a fonte oficial; o registro Fundamentus do BTCI11 foi excluído pelo usuário.

## 6. Decisões vigentes

- Fonte oficial de dividendos e cotações: UseBolsaAI. A Fundamentus não alimenta mais esses dados.
- Cotações: seg–sáb às 06:30 (Brasília), `30 9 * * 2-6`. Dividendos: diário às 06:00, `0 9 * * *`.
- Não migrar para Vercel Schedules por enquanto: ainda em beta; a migração é uma mudança de configuração e o código das rotas continua valendo. Reavaliar quando sair do beta ou se houver necessidade real (por exemplo, mais de uma execução por dia).
- Registros órfãos: só listar; apagar apenas com autorização do usuário.
- Mudanças na `main` só com autorização explícita do usuário (tudo que entra na `main` vai para produção). Branch e PR são opcionais.
- Precisão máxima para fundos pequenos não é prioridade, segundo o usuário.

## 7. Próximos passos

0. Aplicar a migration `202611270001_add_fund_indicators.sql` no Supabase (SQL Editor) ANTES do merge do PR de indicadores; depois conferir a primeira execução de `/api/cron/indicadores` em `importacoes` e o MXRF11 no site (último dividendo 0,095).
1. Acompanhar `Órfãos` nas próximas execuções (de 26/11 a 28/11: 0). Se aparecerem, decidir manter, corrigir ou apagar, com autorização do usuário.
2. Concluir a verificação do domínio no Google Search Console e enviar `https://fiipro.com.br/sitemap.xml`; acompanhar a indexação das páginas de fundo nas semanas seguintes. `acessos_fundos` segue com insert público (avaliar limite se aparecer abuso).
2b. (Feito em 27/11.) Decidir sobre os 9 fundos novos sem dividendos na API (BSLT11, CTXT11, EGDB11, FIVN11, GCDL11, HOMS11, TRUE11, VPPR11, VVCO11): a recomendação é desativar no admin. Definir o segmento de CCME11, KNPR11 e VIUR11 e revisar os fundos novos com segmento "Fundos de Fundos" vindo do tipo da CVM (ex.: HOFC11, VVCO11, SJAU11, GFDL11, MGHT11). Corrigir à mão no banco os nomes com siglas em minúsculas (ex.: Tzdk, Pdpsc, Xlpr) e abreviações da CVM. Ativar no admin RBHG11 e RBHY11 se for o caso (vieram sem número de cotistas). Avaliar rodar a rota de cadastro periodicamente para captar IPOs (entrando desativados) e lembrar que o histórico de cotações dos fundos novos começa no dia da entrada.
2c. Revisar nomes do cadastro original: a API lista APTO11 como "Navi Residencial" e AIEC11 como "Arch Edifícios Corporativos", enquanto o cadastro tem "Autonomy Edifícios Corporativos" nos dois; revisar também `tipo_fundo` x `segmento` (ex.: CARE11).
2d. Layout, fase 2 (depende de decisões e de backend novo): foto do usuário na home, login e favoritos (Supabase Auth), alertas de dividendos por e-mail, link de vídeo do canal por fundo (campo no banco e no admin), newsletter, lista de fundos em tabela com ordenação, e área Premium e curso (preços e textos ainda não definidos). Antes de cobrar por dados, conferir os termos de uso da UseBolsaAI e as regras da CVM para conteúdo de investimento.
3. Acompanhar os fundos cuja data de pregão não avança (em 27/11, 2 fundos com 05/11).
3b. Confirmar com o administrador do HAAA11 a situação do evento de R$ 1,39 (data-com 30/12/2025).
4. Conferir se a execução de cotações continua pegando o dia anterior nos próximos dias; ajustar o horário se vier "sem alteração".
5. (Opcional) Avaliar `years=1` nas consultas de dividendos, como sugere o provedor.
6. (Opcional) Definir o critério de DY a exibir: dividendos pagos ou declarados.
7. Reavaliar Vercel Schedules quando sair do beta.
8. Teste em ADVPL/Protheus (`TSTUSBOLSA.PRW`, FWRest, parâmetro `MV_USBKEY`): proposto, ainda não compilado nem testado no AppServer; conferir a assinatura dos métodos FWRest na versão do Protheus.

## 8. Variáveis de ambiente (nomes, sem valores)

`CRON_SECRET`, `USEBOLSAI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL` (ou `SUPABASE_URL`), `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Cadastradas na Vercel para All Environments.

## 9. Links úteis

- GitHub: https://github.com/rodolforosseto-alt/fiipro-platform
- Vercel: https://vercel.com/fiip-ro/fiipro-platform
- Cron Jobs: https://vercel.com/docs/cron-jobs
- Schedules: https://vercel.com/docs/schedules
