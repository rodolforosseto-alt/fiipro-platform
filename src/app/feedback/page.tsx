import { pageMetadata } from "@/lib/seo";
import { FeedbackForm } from "@/features/feedback/components/FeedbackForm";


export const metadata = pageMetadata({
  title: "Enviar sugestão",
  description: "Sugira melhorias, aponte erros ou tire dúvidas sobre o FIIPro.",
  path: "/feedback",
});

export default function FeedbackPage(){

return (

<div className="mx-auto max-w-3xl p-8">


<h1 className="text-4xl font-bold">

Ajude a construir o FIIPro

</h1>


<p className="mt-4 text-gray-600">

Estamos criando uma plataforma de fundos imobiliários
e sua opinião ajuda a definir as próximas melhorias.

</p>


<div className="mt-10">

<FeedbackForm/>

</div>


</div>

)

}