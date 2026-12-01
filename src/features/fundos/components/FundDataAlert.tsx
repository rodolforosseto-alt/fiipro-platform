interface Props {
  alertas: string[];
}

// Aviso para indicadores fora do comum (regras em src/lib/fund-calcs.ts, alertasDoFundo).
// O texto não afirma que o dado está errado: pode ser um evento não ajustado ou risco real do fundo.
export function FundDataAlert({ alertas }: Props) {
  if (alertas.length === 0) return null;

  return (
    <div role="note" className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
      <p className="font-bold">Indicadores fora do comum</p>
      <p className="mt-1 text-sm">
        {alertas.join(" e ")}. Isso pode vir de um evento ainda não ajustado nos dados (como grupamento,
        desdobramento ou amortização) ou de uma situação real de risco do fundo. Confira os informes
        oficiais antes de tirar conclusões. Por isso, este fundo fica fora dos rankings da página inicial.
      </p>
    </div>
  );
}
