import type { ResumoCampanha } from "@/lib/campanha";

interface Props {
  campanhas: ResumoCampanha[];
  total: number;
  erro: string | null;
  dias: number;
}

/** Visitas que chegaram por links com utm (ManyChat, bio etc.). */
export function CampanhasPanel({ campanhas, total, erro, dias }: Props) {
  return (
    <div className="mt-8 rounded-xl border p-6">
      <h2 className="text-xl font-bold">Visitas por campanha</h2>
      <p className="mt-1 text-sm text-gray-600">
        Últimos {dias} dias · {total} visitas · uma por sessão do navegador e campanha
      </p>

      {erro ? (
        <p className="mt-4 text-sm text-red-700">{erro}</p>
      ) : campanhas.length === 0 ? (
        <p className="mt-4 text-sm text-gray-600">Nenhuma visita com utm no período.</p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2">Campanha</th>
              <th className="py-2">Origem</th>
              <th className="py-2 text-right">Visitas</th>
            </tr>
          </thead>
          <tbody>
            {campanhas.map((c) => (
              <tr key={`${c.origem}-${c.campanha}`} className="border-b">
                <td className="py-2 font-mono">{c.campanha}</td>
                <td className="py-2">{c.origem}</td>
                <td className="py-2 text-right font-semibold">{c.visitas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
