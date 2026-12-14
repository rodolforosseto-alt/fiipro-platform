"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatarPrazo, MESES_MAXIMOS } from "@/lib/bola-de-neve";
import { formatDecimal, formatDividend } from "@/lib/format";

import { CalculatorResult } from "../types/calculator";

import { currency, inteiro, mesEstimado, rotuloMes } from "./resultado-utils";
import { ComparacaoReinvestimento } from "./SnowballResult";


interface Props {
  result: CalculatorResult;
}


function TooltipRenda({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border bg-white p-3 shadow">
      <p className="font-semibold">{label}</p>
      <p className="mt-1 text-brand">
        Renda por mês: {currency(payload[0].value)}
      </p>
    </div>
  );
}


/** Resultado do modo "meta de renda": quantas cotas, quanto investir e em quanto tempo. */
export function RendaResult({ result }: Props) {
  const {
    rendaDesejada,
    cotasParaRenda,
    cotacao,
    dividendo,
    aporteMensal,
    reinvestir,
    projecao,
    projecaoAlternativa,
    projecaoBolaDeNeve,
  } = result;

  if (cotasParaRenda === 0 || !projecao) {
    return (
      <div className="mt-8 rounded-xl border p-6">
        <p className="text-gray-600">
          Informe a renda que você quer, o preço da cota e um dividendo mensal
          maior que zero para ver quanto precisa investir.
        </p>
      </div>
    );
  }

  const quantidadeAtual = projecao.serie[0].cotas;
  const investimentoTotal = cotasParaRenda * cotacao;
  const cotasFaltando = Math.max(0, cotasParaRenda - quantidadeAtual);
  const valorFaltando = cotasFaltando * cotacao;
  const { meses, final, serie } = projecao;

  const marcoBola = projecaoBolaDeNeve?.meses ?? null;
  const mostrarMarco = marcoBola !== null && marcoBola > 0 && (meses === null || marcoBola < meses);

  const dados = serie.map((p) => ({
    rotulo: rotuloMes(p.mes),
    renda: Number(p.rendaMensal.toFixed(2)),
  }));

  return (
    <section className="mt-8">

      <h2 className="text-2xl font-bold">
        Para receber {currency(rendaDesejada)} por mês
      </h2>


      <div className="mt-5 grid gap-4 md:grid-cols-3">

        <div className="rounded-xl border p-5">
          <p className="text-sm text-gray-500">
            Cotas necessárias
          </p>
          <strong className="text-xl text-brand">
            {inteiro(cotasParaRenda)} cotas
          </strong>
          <p className="mt-1 text-xs text-gray-500">
            {currency(rendaDesejada)} ÷ R$ {formatDividend(dividendo)} por cota
          </p>
        </div>

        <div className="rounded-xl border p-5">
          <p className="text-sm text-gray-500">
            Investimento total, na cotação de hoje
          </p>
          <strong className="text-xl">
            {currency(investimentoTotal)}
          </strong>
        </div>

        <div className="rounded-xl border p-5">
          <p className="text-sm text-gray-500">
            Quanto falta
          </p>
          <strong className="text-xl">
            {cotasFaltando === 0 ? "Nada" : `${inteiro(cotasFaltando)} cotas`}
          </strong>
          {cotasFaltando > 0 && (
            <p className="mt-1 text-xs text-gray-500">
              cerca de {currency(valorFaltando)}
            </p>
          )}
        </div>

      </div>


      <h2 className="mt-10 text-2xl font-bold">
        Em quanto tempo você chega lá
      </h2>

      <div className="mt-5 rounded-xl border p-6">

        {meses === 0 ? (
          <>
            <p className="text-3xl font-bold text-brand">
              Você já chegou lá!
            </p>
            <p className="mt-2 text-gray-600">
              Com {inteiro(final.cotas)} cotas, seus dividendos já pagam
              {" "}{currency(final.rendaMensal)} por mês.
            </p>
          </>
        ) : meses === null ? (
          <>
            <p className="text-2xl font-bold">
              Mais de {MESES_MAXIMOS / 12} anos
            </p>
            <p className="mt-2 text-gray-600">
              Com esses valores, você não chega a essa renda em até {MESES_MAXIMOS / 12} anos.
              Tente aumentar o aporte mensal, reinvestir os dividendos ou começar
              por uma meta menor.
            </p>
          </>
        ) : (
          <>
            <p className="text-gray-600">
              Mantidos o aporte de {currency(aporteMensal)} por mês, o preço e o
              dividendo informados, você deve chegar a {currency(rendaDesejada)} por mês em:
            </p>
            <p className="mt-2 text-4xl font-bold text-brand">
              {formatarPrazo(meses)}
            </p>
            <p className="mt-1 text-gray-600">
              Por volta de {mesEstimado(meses)}, com {inteiro(final.cotas)} cotas.
            </p>
          </>
        )}

        <ComparacaoReinvestimento
          reinvestir={reinvestir}
          projecao={projecao}
          alternativa={projecaoAlternativa}
        />

        {mostrarMarco && marcoBola !== null && (
          <p className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
            No caminho: em {formatarPrazo(marcoBola)} você chega à bola de neve,
            com {inteiro(projecaoBolaDeNeve!.meta)} cotas. A partir daí, o dividendo
            de cada mês já compra uma cota nova.
          </p>
        )}

      </div>


      {meses !== 0 && (
        <>
          <div className="mt-5 grid gap-4 md:grid-cols-2">

            <div className="rounded-xl border p-5">
              <p className="text-sm text-gray-500">
                Total que você vai aportar
              </p>
              <strong className="text-xl">
                {currency(final.totalAportado)}
              </strong>
            </div>

            <div className="rounded-xl border p-5">
              <p className="text-sm text-gray-500">
                {reinvestir ? "Dividendos reinvestidos" : "Dividendos recebidos"}
              </p>
              <strong className="text-xl text-brand">
                {currency(final.dividendosRecebidos)}
              </strong>
            </div>

          </div>


          <div className="mt-6 h-80 rounded-xl border p-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dados}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="rotulo" interval="preserveStartEnd" />
                <YAxis tickFormatter={(valor) => `R$ ${formatDecimal(valor)}`} />
                <Tooltip content={<TooltipRenda />} />
                <ReferenceLine
                  y={rendaDesejada}
                  ifOverflow="extendDomain"
                  stroke="#3f6b10"
                  strokeDasharray="6 4"
                  label={{ value: "Sua meta", position: "insideTopLeft", fill: "#3f6b10", fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="renda"
                  stroke="#3f6b10"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-sm text-gray-500">
            A linha mostra a renda por mês. Você chega lá quando ela alcança a
            linha tracejada, a sua meta.
          </p>


          <div className="mt-6 overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="p-3 font-medium">Quando</th>
                  <th className="p-3 text-right font-medium">Cotas</th>
                  <th className="p-3 text-right font-medium">Renda por mês</th>
                  <th className="p-3 text-right font-medium">Total aportado</th>
                  <th className="p-3 text-right font-medium">Patrimônio</th>
                </tr>
              </thead>
              <tbody>
                {serie.map((p) => (
                  <tr key={p.mes} className="border-t">
                    <td className="p-3">{rotuloMes(p.mes)}</td>
                    <td className="p-3 text-right">{inteiro(p.cotas)}</td>
                    <td className="p-3 text-right text-brand">{currency(p.rendaMensal)}</td>
                    <td className="p-3 text-right">{currency(p.totalAportado)}</td>
                    <td className="p-3 text-right">{currency(p.patrimonio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}


      <p className="mt-6 text-sm text-gray-500">
        Simulação educativa: considera preço e dividendo constantes, compra só
        de cotas inteiras (o troco fica para o mês seguinte) e não inclui
        impostos, taxas nem valorização da cota. Dividendos variam e
        rentabilidade passada não garante rentabilidade futura. Não é
        recomendação de investimento.
      </p>

    </section>
  );
}
