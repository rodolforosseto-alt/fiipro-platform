import { pageMetadata } from "@/lib/seo";
import Link from "next/link";

import { getFundoByTicker } from "@/features/fundos/services/fundos.service";

import { CalculatorForm } from "@/features/calculadora/components/CalculatorForm";

import { FundSelector }
from "@/features/calculadora/components/FundSelector";

export const metadata = pageMetadata({
  title: "Calculadora bola de neve de FIIs",
  description:
    "Simule em quanto tempo os dividendos de um fundo imobiliário passam a comprar uma cota nova por mês, com aporte mensal e reinvestimento.",
  path: "/calculadora",
});

interface Props {

  searchParams: Promise<{
    fundo?: string;
    modo?: string;
    renda?: string;
  }>;

}


export default async function CalculadoraPage({
  searchParams,
}: Props) {

  const params = await searchParams;

  const ticker = params.fundo;

  // ?modo=renda&renda=1000 abre direto no modo "meta de renda" (links de vídeos e DMs).
  const modoInicial = params.modo === "renda" ? "renda" : "bola";
  const rendaParam = Number(params.renda);
  const rendaInicial =
    Number.isFinite(rendaParam) && rendaParam > 0 && rendaParam <= 1_000_000
      ? rendaParam
      : undefined;

  // Mantém o modo e a renda quando a pessoa escolhe o fundo na lista.
  const sufixoLink = modoInicial === "renda"
    ? `&modo=renda${rendaInicial ? `&renda=${rendaInicial}` : ""}`
    : "";


  if (!ticker) {

    return (

      <div className="p-8">

        <h1 className="text-4xl font-bold">
          Calculadora Bola de Neve
        </h1>

        <p className="mt-3 text-gray-600">
          Escolha primeiro um fundo imobiliário
          para realizar a simulação.
        </p>

        <FundSelector sufixoLink={sufixoLink} />

      </div>

    );
  }


  const fundo =
    await getFundoByTicker(ticker);


  if (!fundo) {

    return (

      <div className="p-8">

        <h1 className="text-3xl font-bold">
          Fundo não encontrado
        </h1>

        <Link
          href="/fundos"
          className="mt-6 inline-block text-brand"
        >
          Voltar para fundos
        </Link>

      </div>

    );
  }


  return (

    <div className="mx-auto max-w-5xl p-8">

      <h1 className="text-4xl font-bold">
        Calculadora Bola de Neve
      </h1>

      <p className="mt-3 text-gray-600">
        Descubra em quanto tempo seus dividendos passam a comprar
        ao menos uma nova cota por mês, ou quanto precisa investir
        para receber a renda mensal que você quer.
      </p>


      <div className="mt-8">

        <CalculatorForm
          ticker={fundo.ticker}
          cotacao={Number(fundo.cotacao)}
          dividendo={Number(
            fundo.ultimo_dividendo
          )}
          modoInicial={modoInicial}
          rendaInicial={rendaInicial}
        />

      </div>

    </div>

  );

}