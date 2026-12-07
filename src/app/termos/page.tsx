import Link from "next/link";

import { LegalPage } from "@/components/layout/LegalPage";
import { pageMetadata } from "@/lib/seo";
import { CONTATO_EMAIL } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Termos de uso",
  description: "Condições de uso do FIIPro: conteúdo informativo, origem e limitações dos dados.",
  path: "/termos",
});

export default function TermosPage() {
  return (
    <LegalPage titulo="Termos de uso" atualizadoEm="07/12/2026">
      <p>
        Ao usar o FIIPro (fiipro.com.br), mantido por Rodolfo Rosseto, você concorda com estes termos.
        Se não concordar, não use o site.
      </p>

      <h2>Não é recomendação de investimento</h2>
      <p>
        Todo o conteúdo do FIIPro (cotações, dividendos, indicadores, rankings, alertas e
        simulações) tem finalidade informativa e educacional. Nada aqui é recomendação, oferta ou
        solicitação de compra ou venda de qualquer ativo, nem consultoria de investimentos. Decisões
        de investimento são de sua responsabilidade; se precisar, procure um profissional
        certificado. Rentabilidade passada não garante resultados futuros.
      </p>

      <h2>Origem e limitações dos dados</h2>
      <ul>
        <li>
          Os dados vêm de fontes de terceiros e de informes publicados pelos fundos, e são
          atualizados uma vez por dia, não em tempo real.
        </li>
        <li>
          Informes mensais têm defasagem: cada página mostra a data de referência dos indicadores.
        </li>
        <li>
          Podem ocorrer atrasos, falhas ou erros. Fazemos checagens automáticas e marcamos números
          fora do comum, mas não garantimos que todas as informações estejam completas ou corretas.
          Confira sempre nos documentos oficiais do fundo antes de decidir.
        </li>
        <li>
          A calculadora usa um modelo simplificado (preço e dividendo constantes, sem impostos nem
          taxas) e não é uma previsão.
        </li>
      </ul>

      <h2>Uso permitido</h2>
      <p>
        Você pode consultar e compartilhar links das páginas. Não é permitido copiar a base de dados
        de forma automatizada (robôs, raspagem), sobrecarregar o site ou usar os formulários para
        enviar spam.
      </p>

      <h2>Responsabilidade</h2>
      <p>
        O FIIPro não se responsabiliza por perdas ou decisões tomadas com base nas informações do
        site. O serviço é oferecido como está e pode ser alterado, suspenso ou encerrado a qualquer
        momento.
      </p>

      <h2>Privacidade</h2>
      <p>
        O tratamento de dados pessoais está descrito na{" "}
        <Link href="/privacidade">política de privacidade</Link>.
      </p>

      <h2>Contato</h2>
      <p>
        Dúvidas sobre estes termos: <a href={`mailto:${CONTATO_EMAIL}`}>{CONTATO_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
