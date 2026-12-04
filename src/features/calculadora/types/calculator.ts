import type { ProjecaoBolaDeNeve } from "@/lib/bola-de-neve";

export interface CalculatorInput {
  quantidade: number;
  cotacao: number;
  dividendo: number;
  aporteMensal: number;
  reinvestir: boolean;
}

export interface CalculatorResult {
  cotacao: number;
  dividendo: number;
  aporteMensal: number;
  reinvestir: boolean;
  valorPosicaoAtual: number;
  rendaMensal: number;
  cotasEquivalentes: number;
  novasCotasInteiras: number;
  saldoRestante: number;
  cotasParaUmaNovaCota: number;
  /** Projeção com a opção escolhida (com ou sem reinvestimento). */
  projecao: ProjecaoBolaDeNeve | null;
  /** Mesma projeção com a opção oposta, para comparar o efeito do reinvestimento. */
  projecaoAlternativa: ProjecaoBolaDeNeve | null;
}
