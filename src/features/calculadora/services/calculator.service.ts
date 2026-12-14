import { cotasParaRenda, metaBolaDeNeve, projetarBolaDeNeve } from "@/lib/bola-de-neve";

import { CalculatorInput, CalculatorResult } from "../types/calculator";

export function calculateSnowball(input: CalculatorInput): CalculatorResult {
  const { modo, rendaDesejada, quantidade, cotacao, dividendo, aporteMensal, reinvestir } = input;

  const valorPosicaoAtual = quantidade * cotacao;
  const rendaMensal = quantidade * dividendo;
  const cotasEquivalentes = cotacao > 0 ? rendaMensal / cotacao : 0;
  const novasCotasInteiras = Math.floor(cotasEquivalentes);
  const saldoRestante = rendaMensal - novasCotasInteiras * cotacao;
  const cotasParaUmaNovaCota = metaBolaDeNeve(cotacao, dividendo);

  const cotasRenda = modo === "renda" ? cotasParaRenda(rendaDesejada, dividendo) : 0;

  const bolaDeNeve = { cotasIniciais: quantidade, aporteMensal, cotacao, dividendo };
  // No modo "renda", a meta da projeção é a quantidade de cotas que paga a renda desejada.
  const base = modo === "renda" ? { ...bolaDeNeve, metaCotas: cotasRenda } : bolaDeNeve;
  const semMeta = modo === "renda" && cotasRenda === 0;

  return {
    modo,
    rendaDesejada,
    cotasParaRenda: cotasRenda,
    projecaoBolaDeNeve: modo === "renda" ? projetarBolaDeNeve({ ...bolaDeNeve, reinvestir }) : null,
    cotacao,
    dividendo,
    aporteMensal,
    reinvestir,
    valorPosicaoAtual,
    rendaMensal,
    cotasEquivalentes,
    novasCotasInteiras,
    saldoRestante,
    cotasParaUmaNovaCota,
    projecao: semMeta ? null : projetarBolaDeNeve({ ...base, reinvestir }),
    projecaoAlternativa: semMeta ? null : projetarBolaDeNeve({ ...base, reinvestir: !reinvestir }),
  };
}
