import { getFundos }
from "@/features/fundos/services/fundos.service";

import { FundSelectorClient, type FundoSelecionavel } from "./FundSelectorClient";


interface Props {
  /** Parâmetros extras mantidos no link do fundo (ex.: "&modo=renda&renda=1000"). */
  sufixoLink?: string;
}


export async function FundSelector({ sufixoLink = "" }: Props) {

  const fundos = await getFundos();

  // Só o necessário para a busca, para não mandar todos os campos ao navegador.
  const lista: FundoSelecionavel[] = (fundos ?? []).map((f) => ({
    id: String(f.id),
    ticker: String(f.ticker),
    nome: f.nome ?? null,
    segmento: f.segmento ?? null,
    numero_cotistas: f.numero_cotistas ?? null,
  }));

  return (

    <div className="mt-8">

      <h2 className="text-xl font-bold">
        Escolha um fundo para simular
      </h2>

      <p className="mt-2 text-gray-600">
        Busque pelo ticker ou pelo nome do fundo imobiliário.
      </p>

      <FundSelectorClient fundos={lista} sufixoLink={sufixoLink} />

    </div>

  );

}
