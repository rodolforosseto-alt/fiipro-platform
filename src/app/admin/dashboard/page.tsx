import { AdminGuard }
from "../components/AdminGuard";

import { AdminLogin }
from "../components/AdminLogin";

import { isAdminAuthenticated }
from "@/lib/admin-session";

import { AdminMetricCard }
from "@/features/admin/components/AdminMetricCard";

import { MostAccessedFunds }
from "@/features/admin/components/MostAccessedFunds";

import {
  getAdminMetrics,
  getMostAccessedFunds,
  getRecentImports,
  getRecentFeedbacks,
  getAdminFundos,
  getResumoUsuarios,
  getVisitasCampanhas
}
from "@/features/admin/services/admin.service";

import { ImportHistory }
from "@/features/admin/components/ImportHistory";

import { FundosAtivosPanel }
from "@/features/admin/components/FundosAtivosPanel";

import { DesativadosElegiveisPanel }
from "@/features/admin/components/DesativadosElegiveisPanel";

import { FeedbackList }
from "@/features/admin/components/FeedbackList";

import { FundosParaRevisar }
from "@/features/admin/components/FundosParaRevisar";

import { AdminSectionTitle }
from "@/features/admin/components/AdminSectionTitle";

import { UsuariosResumo }
from "@/features/admin/components/UsuariosResumo";

import { CampanhasPanel }
from "@/features/admin/components/CampanhasPanel";

export default async function DashboardPage(){

// Os dados só são consultados depois de validar a sessão do admin.
if(!(await isAdminAuthenticated())){

return <AdminLogin />;

}


const metrics =
await getAdminMetrics();

const fundosMaisAcessados =
await getMostAccessedFunds();

const importacoes =
await getRecentImports();

const feedbacks =
await getRecentFeedbacks();

const fundosAdmin =
await getAdminFundos();

const usuarios =
await getResumoUsuarios();

const campanhas =
await getVisitasCampanhas(30);


return (

<AdminGuard>

<main className="p-8">


<h1 className="text-3xl font-bold">
Dashboard FIIPro
</h1>


<section className="mt-10">

<AdminSectionTitle

title="📊 Visão geral"

description="Resumo atual da plataforma"

/>


<div className="grid gap-5 md:grid-cols-4">


<AdminMetricCard

title="Fundos cadastrados"

value={metrics.totalFundos}

/>


<AdminMetricCard

title="Acessos aos fundos"

value={metrics.totalAcessos}

/>


<AdminMetricCard

title="Importações realizadas"

value={metrics.totalImportacoes}

/>


<AdminMetricCard

title="Feedbacks recebidos"

value={metrics.totalFeedbacks}

/>


</div>
</section>


<section className="mt-10">

<AdminSectionTitle

title="🔐 Usuários cadastrados"

description="Login com Google, favoritos e carteiras"

/>

<UsuariosResumo

resumo={usuarios.resumo}

erro={usuarios.erro}

/>

</section>


<section className="mt-10">

<AdminSectionTitle

title="👥 Interesse dos usuários"

description="Fundos mais acessados pelos visitantes"

/>


<MostAccessedFunds

fundos={fundosMaisAcessados}

/>

<CampanhasPanel

campanhas={campanhas.campanhas}

total={campanhas.total}

erro={campanhas.erro}

dias={30}

/>

</section>



<section className="mt-10">

<AdminSectionTitle

title="⚙ Operação"

description="Acompanhamento das cargas de dados"

/>


<ImportHistory

importacoes={importacoes}

/>

</section>



<section className="mt-10">

<AdminSectionTitle

title="🗂 Fundos"

description="Ative ou desative fundos. Fundo desativado some do site e deixa de ser atualizado."

/>


<FundosAtivosPanel

fundos={fundosAdmin}

/>

<DesativadosElegiveisPanel />

</section>



<section className="mt-10">

<AdminSectionTitle

title="Dados para revisar"

description="Fundos ativos com indicadores fora do comum. Ficam fora dos rankings da home e mostram um aviso na página."

/>

<FundosParaRevisar

fundos={fundosAdmin}

/>

</section>


<section className="mt-10">

<AdminSectionTitle

title="💬 Comunicação"

description="Sugestões enviadas pelos usuários"

/>


<FeedbackList

feedbacks={feedbacks}

/>

</section>



</main>

</AdminGuard>


)

}