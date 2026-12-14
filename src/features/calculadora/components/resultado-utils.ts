// Formatação compartilhada pelos resultados da calculadora (bola de neve e meta de renda).
import { formatarPrazo } from "@/lib/bola-de-neve";

export function currency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function inteiro(value: number) {
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
}

/** Mês e ano estimados a partir de hoje: "março de 2029". */
export function mesEstimado(meses: number): string {
  const data = new Date();
  data.setDate(1);
  data.setMonth(data.getMonth() + meses);
  return data.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

export function rotuloMes(mes: number): string {
  if (mes === 0) return "Hoje";
  if (mes % 12 === 0) return `${mes / 12}º ano`;
  return formatarPrazo(mes);
}
