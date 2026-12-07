import { pageMetadata } from "@/lib/seo";
import { getFundos } from "@/features/fundos/services/fundos.service";

import { FundosPageClient } from "@/features/fundos/components/FundosPageClient";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Fundos imobiliários: lista completa com DY e P/VP",
  description:
    "Busque entre mais de 260 FIIs e compare cotação, último dividendo, dividend yield e P/VP, com filtro por segmento.",
  path: "/fundos",
});

export default async function FundosPage(){


const fundos = await getFundos();




return (

<div className="mx-auto w-full max-w-6xl px-6 py-10">


<h1 className="font-display text-6xl uppercase leading-none tracking-wide text-ink">

Fundos Imobiliários

</h1>


<p className="mt-3 text-muted">

Encontre informações dos principais FIIs.

</p>


<div className="mt-8">

<FundosPageClient initialFundos={fundos}/>

</div>


</div>

)

}