import { metaBolaDeNeve, projetarBolaDeNeve } from "@/lib/bola-de-neve";

import { CalculatorInput, CalculatorResult } from "../types/calculator";

export function calculateSnowball(input: CalculatorInput): CalculatorResult {
  const { quantidade, cotacao, dividendo, aporteMensal, reinvestir } = input;

  const valorPosicaoAtual = quantidade * cotacao;
  const rendaMensal = quantidade * dividendo;
  const cotasEquivalentes = cotacao > 0 ? rendaMensal / cotacao : 0;
  const novasCotasInteiras = Math.floor(cotasEquivalentes);
  const saldoRestante = rendaMensal - novasCotasInteiras * cotacao;
  const cotasParaUmaNovaCota = metaBolaDeNeve(cotacao, dividendo);

  const base = { cotasIniciais: quantidade, aporteMensal, cotacao, dividendo };

  return {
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
    projecao: projetarBolaDeNeve({ ...base, reinvestir }),
    projecaoAlternativa: projetarBolaDeNeve({ ...base, reinvestir: !reinvestir }),
  };
}
