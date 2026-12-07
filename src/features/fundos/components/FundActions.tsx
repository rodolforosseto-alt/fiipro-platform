import Link from "next/link";

import { FavoriteButton } from "@/features/favoritos/FavoriteButton";


interface Props {
  fundoId: string;
  ticker: string;
}


export function FundActions({
  fundoId,
  ticker,
}: Props) {

  return (

    <div className="mt-8 flex flex-wrap items-start gap-4">


      <Link
        href={`/calculadora?fundo=${encodeURIComponent(
          ticker
        )}`}
        className="rounded-lg bg-brand px-5 py-3 text-white"
      >
        Calcular bola de neve
      </Link>


      <FavoriteButton fundoId={fundoId} ticker={ticker} />

      <Link
        href={`/carteira?adicionar=${encodeURIComponent(ticker)}`}
        className="rounded-lg border border-line bg-white px-5 py-3 font-semibold text-ink hover:border-brand"
      >
        Adicionar à carteira
      </Link>


    </div>

  );

}