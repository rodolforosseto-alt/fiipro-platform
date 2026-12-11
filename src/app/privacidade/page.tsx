import Link from "next/link";

import { LegalPage } from "@/components/layout/LegalPage";
import { pageMetadata } from "@/lib/seo";
import { CONTATO_EMAIL } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Política de privacidade",
  description: "Quais dados o FIIPro coleta, para quê, por quanto tempo e como pedir a exclusão.",
  path: "/privacidade",
});

export default function PrivacidadePage() {
  return (
    <LegalPage titulo="Política de privacidade" atualizadoEm="07/12/2026 (login com Google e carteira)">
      <p>
        O FIIPro (fiipro.com.br) é mantido por Rodolfo Rosseto, responsável pelo tratamento dos dados
        descritos aqui, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD). Para
        navegar no site e consultar os fundos você não precisa se cadastrar nem informar nenhum dado
        pessoal. A conta é opcional e serve para salvar seus fundos favoritos.
      </p>

      <h2>Quais dados coletamos</h2>
      <ul>
        <li>
          <strong>Conta (login com Google):</strong> se você escolher entrar, recebemos do Google seu nome, e-mail,
          foto de perfil e um identificador da conta. Não recebemos sua senha.
        </li>
        <li>
          <strong>Fundos favoritos e carteira:</strong> a lista de fundos que você salvar e, se usar a
          carteira, a quantidade de cotas e o preço médio que você informar, ligados à sua conta.
        </li>
        <li>
          <strong>Formulários de contato e de sugestão:</strong> nome, e-mail e a mensagem que você
          escrever. Só são coletados se você enviar o formulário.
        </li>
        <li>
          <strong>Estatística de páginas visitadas:</strong> registramos qual página de fundo foi
          aberta e quando, para saber quais fundos interessam mais. Esse registro não guarda nome,
          e-mail, endereço IP nem qualquer dado que identifique você.
        </li>
        <li>
          <strong>Origem das visitas por links de divulgação:</strong> quando você chega por um link
          nosso com parâmetros de campanha (por exemplo, enviado no Instagram), registramos a página,
          a origem e o nome da campanha, para saber quais conteúdos trazem visitantes. Também não
          guarda nome, e-mail, endereço IP nem qualquer dado que identifique você.
        </li>
        <li>
          <strong>Registros técnicos da hospedagem:</strong> a Vercel, que hospeda o site, mantém por
          pouco tempo registros de acesso (como endereço IP e navegador) para segurança e
          funcionamento do serviço.
        </li>
      </ul>
      <p>
        O site não usa cookies de publicidade nem de rastreamento. Quem entra com a conta Google fica
        com a sessão de login guardada no próprio navegador, para não precisar entrar de novo a cada
        visita. O único cookie existente é o de sessão da área administrativa, usado só pelo
        responsável pelo site.
      </p>

      <h2>Para que usamos</h2>
      <ul>
        <li>Manter sua conta e mostrar seus favoritos e sua carteira (base legal: execução do serviço que você pediu ao criar a conta).</li>
        <li>Responder ao seu contato ou analisar a sua sugestão (base legal: seu consentimento ao enviar o formulário).</li>
        <li>Melhorar o conteúdo do site e entender quais fundos são mais procurados (base legal: legítimo interesse, sem identificar ninguém).</li>
        <li>Manter o site seguro e funcionando (base legal: legítimo interesse).</li>
      </ul>
      <p>Não vendemos, alugamos nem compartilhamos seus dados com terceiros para fins de marketing.</p>

      <h2>Onde ficam e com quem são compartilhados</h2>
      <p>
        Os dados ficam armazenados no Supabase (banco de dados) e o site roda na Vercel. Esses
        fornecedores podem processar dados fora do Brasil, com medidas de segurança contratuais. O
        acesso aos dados dos formulários é restrito ao responsável pelo site. Cada usuário só
        consegue ver os próprios favoritos e a própria carteira. O login é feito pelo Google, que também trata dados conforme
        a política de privacidade dele.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Conta, favoritos e carteira ficam guardados enquanto a conta existir. Você pode excluir tudo a qualquer
        momento em &quot;Minha conta&quot;, e a exclusão é imediata.
      </p>
      <p>
        Mensagens de contato e sugestões são guardadas por até 12 meses depois do último contato, ou
        até você pedir a exclusão, o que acontecer primeiro. A estatística de páginas visitadas não
        identifica pessoas e pode ser mantida por mais tempo.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir, a qualquer momento, a confirmação de que temos dados seus, o acesso, a
        correção ou a exclusão deles, e revogar o consentimento. Basta escrever para{" "}
        <a href={`mailto:${CONTATO_EMAIL}`}>{CONTATO_EMAIL}</a> ou usar a página de{" "}
        <Link href="/contato">contato</Link>. Respondemos em até 15 dias. Você também pode procurar a
        Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>Mudanças nesta política</h2>
      <p>
        Se esta política mudar (por exemplo, quando houver alertas por e-mail), a nova versão será
        publicada nesta página com a data de atualização.
      </p>
    </LegalPage>
  );
}
