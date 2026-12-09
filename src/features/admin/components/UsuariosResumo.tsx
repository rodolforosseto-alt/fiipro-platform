import type { ResumoUsuarios } from "@/lib/admin-usuarios";

const dataHora = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "--";

const diaMes = (isoData: string) => {
  const [, m, d] = isoData.split("-");
  return `${d}/${m}`;
};

function Cartao({ titulo, valor, detalhe }: { titulo: string; valor: number; detalhe?: string }) {
  return (
    <div className="rounded-xl border p-6">
      <p className="text-sm text-gray-500">{titulo}</p>
      <p className="mt-2 text-3xl font-bold">{valor.toLocaleString("pt-BR")}</p>
      {detalhe && <p className="mt-1 text-sm text-gray-500">{detalhe}</p>}
    </div>
  );
}

function Ranking({ titulo, itens, vazio }: { titulo: string; itens: { ticker: string; usuarios: number }[]; vazio: string }) {
  return (
    <div className="rounded-xl border p-6">
      <h3 className="text-lg font-bold">{titulo}</h3>
      {itens.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">{vazio}</p>
      ) : (
        <ol className="mt-4 space-y-2">
          {itens.map((i, idx) => (
            <li key={i.ticker} className="flex justify-between border-b pb-2 text-sm">
              <span>
                {idx + 1}º{" "}
                <a href={`/fundos/${i.ticker}`} className="font-semibold hover:text-brand">
                  {i.ticker}
                </a>
              </span>
              <span className="font-semibold">
                {i.usuarios} {i.usuarios === 1 ? "usuário" : "usuários"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function UsuariosResumo({ resumo, erro }: { resumo: ResumoUsuarios | null; erro: string | null }) {
  if (!resumo) {
    return (
      <p className="rounded-xl border border-red-200 p-6 text-sm text-red-700">
        Não foi possível montar o resumo de usuários{erro ? `: ${erro}` : "."}
      </p>
    );
  }

  const maxSemana = Math.max(1, ...resumo.porSemana.map((s) => s.cadastros));
  const pct = (n: number) => (resumo.total > 0 ? `${Math.round((n / resumo.total) * 100)}% dos usuários` : undefined);

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-4">
        <Cartao titulo="Usuários cadastrados" valor={resumo.total} detalhe={`${resumo.novos7d} nos últimos 7 dias · ${resumo.novos30d} em 30 dias`} />
        <Cartao titulo="Entraram nos últimos 7 dias" valor={resumo.ativos7d} detalhe={pct(resumo.ativos7d)} />
        <Cartao titulo="Usam favoritos" valor={resumo.comFavoritos} detalhe={`${resumo.totalFavoritos} favoritos no total`} />
        <Cartao titulo="Usam a carteira" valor={resumo.comCarteira} detalhe={`${resumo.totalPosicoes} fundos em carteiras`} />
      </div>

      <div className="rounded-xl border p-6">
        <h3 className="text-lg font-bold">Cadastros por semana</h3>
        <p className="text-sm text-gray-500">Últimas 8 semanas (a semana começa na segunda-feira)</p>
        <div className="mt-6 flex h-40 items-end gap-3" role="img" aria-label="Cadastros por semana nas últimas 8 semanas">
          {resumo.porSemana.map((s) => (
            <div key={s.semana} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs font-semibold">{s.cadastros}</span>
              <div
                className="w-full rounded-t bg-brand"
                style={{ height: `${Math.max(2, (s.cadastros / maxSemana) * 120)}px`, opacity: s.cadastros ? 1 : 0.25 }}
              />
              <span className="text-xs text-gray-500">{diaMes(s.semana)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Ranking titulo="Fundos mais favoritados" itens={resumo.maisFavoritados} vazio="Nenhum favorito ainda." />
        <Ranking titulo="Fundos mais presentes nas carteiras" itens={resumo.maisNaCarteira} vazio="Nenhuma carteira ainda." />
      </div>

      <div className="rounded-xl border p-6">
        <h3 className="text-lg font-bold">Últimos cadastros</h3>
        <p className="text-sm text-gray-500">E-mails parcialmente ocultos, para o painel poder aparecer em vídeo ou print.</p>
        {resumo.ultimos.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">Nenhum usuário ainda.</p>
        ) : (
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                <th className="py-2 font-medium">E-mail</th>
                <th className="py-2 font-medium">Cadastro</th>
                <th className="py-2 font-medium">Último acesso</th>
              </tr>
            </thead>
            <tbody>
              {resumo.ultimos.map((u, i) => (
                <tr key={`${u.email}-${i}`} className="border-t">
                  <td className="py-2">{u.email}</td>
                  <td className="py-2">{dataHora(u.criadoEm)}</td>
                  <td className="py-2">{dataHora(u.ultimoAcesso)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
