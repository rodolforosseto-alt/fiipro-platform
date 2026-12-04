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

import { formatarPrazo, MESES_MAXIMOS, type ProjecaoBolaDeNeve } from "@/lib/bola-de-neve";
import { formatDecimal } from "@/lib/format";

import { CalculatorResult } from "../types/calculator";


interface Props {
  result: CalculatorResult;
}


function currency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}


function inteiro(value: number) {
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
}


/** Mês e ano estimados a partir de hoje: "mar. de 2029". */
function mesEstimado(meses: number): string {
  const data = new Date();
  data.setDate(1);
  data.setMonth(data.getMonth() + meses);
  return data.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}


function rotuloMes(mes: number): string {
  if (mes === 0) return "Hoje";
  if (mes % 12 === 0) return `${mes / 12}º ano`;
  return formatarPrazo(mes);
}


function ComparacaoReinvestimento({
  reinvestir,
  projecao,
  alternativa,
}: {
  reinvestir: boolean;
  projecao: ProjecaoBolaDeNeve;
  alternativa: ProjecaoBolaDeNeve | null;
}) {
  if (!alternativa || projecao.meses === 0) return null;

  const prazoAlt = alternativa.meses;

  if (reinvestir) {
    if (prazoAlt === null) {
      return (
        <p className="mt-4 text-sm text-gray-600">
          Sem reinvestir os dividendos, você não chegaria lá em até {MESES_MAXIMOS / 12} anos.
        </p>
      );
    }
    const ganho = projecao.meses === null ? null : prazoAlt - projecao.meses;
    return (
      <p className="mt-4 text-sm text-gray-600">
        Sem reinvestir os dividendos, levaria {formatarPrazo(prazoAlt)}
        {ganho && ganho > 0 ? `: reinvestir adianta ${formatarPrazo(ganho)}.` : "."}
      </p>
    );
  }

  if (prazoAlt === null) return null;
  const ganho = projecao.meses === null ? null : projecao.meses - prazoAlt;
  return (
    <p className="mt-4 text-sm text-gray-600">
      Se você reinvestisse os dividendos, levaria {formatarPrazo(prazoAlt)}
      {ganho && ganho > 0 ? `, ${formatarPrazo(ganho)} a menos.` : "."}
    </p>
  );
}


function TooltipCustom({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border bg-white p-3 shadow">
      <p className="font-semibold">{label}</p>
      <p className="mt-1 text-brand">
        Dividendos por mês: {currency(payload[0].value)}
      </p>
    </div>
  );
}


function Projecao({ result }: Props) {
  const { projecao, projecaoAlternativa, reinvestir, cotacao } = result;

  if (!projecao) {
    return (
      <div className="mt-6 rounded-xl border p-6">
        <p className="text-gray-600">
          Informe o preço da cota e um dividendo mensal maior que zero para
          ver em quanto tempo você chega à bola de neve.
        </p>
      </div>
    );
  }

  const { meses, final, serie, meta } = projecao;

  const dados = serie.map((p) => ({
    rotulo: rotuloMes(p.mes),
    renda: Number(p.rendaMensal.toFixed(2)),
  }));

  return (
    <section className="mt-10">

      <h2 className="text-2xl font-bold">
        Em quanto tempo você chega lá
      </h2>

      <div className="mt-5 rounded-xl border p-6">

        {meses === 0 ? (
          <>
            <p className="text-3xl font-bold text-brand">
              Você já chegou lá!
            </p>
            <p className="mt-2 text-gray-600">
              Com {inteiro(final.cotas)} cotas, seus dividendos mensais já
              compram ao menos uma nova cota por mês.
            </p>
          </>
        ) : meses === null ? (
          <>
            <p className="text-2xl font-bold">
              Mais de {MESES_MAXIMOS / 12} anos
            </p>
            <p className="mt-2 text-gray-600">
              Com esses valores, a bola de neve não chega em até {MESES_MAXIMOS / 12} anos.
              Tente aumentar o aporte mensal ou reinvestir os dividendos.
            </p>
          </>
        ) : (
          <>
            <p className="text-gray-600">
              Mantidos o aporte de {currency(result.aporteMensal)} por mês, o preço
              e o dividendo informados, você deve chegar à bola de neve em:
            </p>
            <p className="mt-2 text-4xl font-bold text-brand">
              {formatarPrazo(meses)}
            </p>
            <p className="mt-1 text-gray-600">
              Por volta de {mesEstimado(meses)}, com {inteiro(final.cotas)} cotas
              (a meta é {inteiro(meta)}).
            </p>
          </>
        )}

        <ComparacaoReinvestimento
          reinvestir={reinvestir}
          projecao={projecao}
          alternativa={projecaoAlternativa}
        />

      </div>


      {meses !== 0 && (
        <>
          <div className="mt-5 grid gap-4 md:grid-cols-3">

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

            <div className="rounded-xl border p-5">
              <p className="text-sm text-gray-500">
                Dividendos por mês {meses === null ? "ao fim da projeção" : "ao chegar lá"}
              </p>
              <strong className="text-xl">
                {currency(final.rendaMensal)}
              </strong>
            </div>

          </div>


          <div className="mt-6 h-80 rounded-xl border p-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dados}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="rotulo" interval="preserveStartEnd" />
                <YAxis tickFormatter={(valor) => `R$ ${formatDecimal(valor)}`} />
                <Tooltip content={<TooltipCustom />} />
                <ReferenceLine
                  y={cotacao}
                  ifOverflow="extendDomain"
                  stroke="#3f6b10"
                  strokeDasharray="6 4"
                  label={{ value: "Preço de 1 cota", position: "insideTopLeft", fill: "#3f6b10", fontSize: 12 }}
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
            A linha mostra os dividendos por mês. A bola de neve começa quando ela
            alcança a linha tracejada, o preço de uma cota.
          </p>


          <div className="mt-6 overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="p-3 font-medium">Quando</th>
                  <th className="p-3 text-right font-medium">Cotas</th>
                  <th className="p-3 text-right font-medium">Dividendos por mês</th>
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

    </section>
  );
}


export function SnowballResult({
  result,
}: Props) {

  return (

    <section className="mt-8">

      <h2 className="text-2xl font-bold">
        Sua bola de neve hoje
      </h2>


      <div className="mt-5 grid gap-4 md:grid-cols-3">

        <div className="rounded-xl border p-5">
          <p className="text-sm text-gray-500">
            Valor atual da posição
          </p>
          <strong className="text-xl">
            {currency(result.valorPosicaoAtual)}
          </strong>
        </div>

        <div className="rounded-xl border p-5">
          <p className="text-sm text-gray-500">
            Dividendos mensais
          </p>
          <strong className="text-xl text-brand">
            {currency(result.rendaMensal)}
          </strong>
        </div>

        <div className="rounded-xl border p-5">
          <p className="text-sm text-gray-500">
            Novas cotas inteiras por mês
          </p>
          <strong className="text-xl">
            {result.novasCotasInteiras}
          </strong>
        </div>

      </div>


      <div className="mt-6 rounded-xl border p-6">
        <p className="text-gray-600">
          Para que os dividendos de um mês comprem uma nova cota,
          você precisa de aproximadamente:
        </p>
        <p className="mt-2 text-3xl font-bold text-brand">
          {inteiro(result.cotasParaUmaNovaCota)} cotas
        </p>
      </div>


      <Projecao result={result} />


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
