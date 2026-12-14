import type { ProjecaoBolaDeNeve } from "@/lib/bola-de-neve";

/** "bola": quando o dividendo do mês compra uma cota; "renda": quando chego a uma renda mensal escolhida. */
export type ModoCalculadora = "bola" | "renda";

export interface CalculatorInput {
  modo: ModoCalculadora;
  /** Renda mensal desejada, em R$ (só no modo "renda"). */
  rendaDesejada: number;
  quantidade: number;
  cotacao: number;
  dividendo: number;
  aporteMensal: number;
  reinvestir: boolean;
}

export interface CalculatorResult {
  modo: ModoCalculadora;
  rendaDesejada: number;
  /** Cotas para receber a renda desejada (0 fora do modo "renda" ou sem dividendo). */
  cotasParaRenda: number;
  /** No modo "renda": projeção até o número mágico, para mostrar o marco no caminho. */
  projecaoBolaDeNeve: ProjecaoBolaDeNeve | null;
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
