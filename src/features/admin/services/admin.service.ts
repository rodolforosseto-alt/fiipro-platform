import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { requireAdmin } from "@/lib/admin-session";
import { resumirUsuarios, type LinhaFundoUsuario, type ResumoUsuarios, type UsuarioBase } from "@/lib/admin-usuarios";
import { resumirCampanhas, type LinhaCampanha, type ResumoCampanha } from "@/lib/campanha";


export async function getRecentFeedbacks(){

await requireAdmin();

const supabase = getSupabaseAdmin();

const { data,error } =

await supabase
.from("feedbacks")
.select("*")
.order(
"created_at",
{
ascending:false
}
)
.limit(10);



if(error){

console.error(
"Erro buscando feedbacks:",
error
);

return [];

}


return data ?? [];

}

export async function getRecentImports(){

await requireAdmin();

const supabase = getSupabaseAdmin();

const { data,error } =

await supabase

.from("importacoes")

.select(`
id,
tipo,
arquivo_nome,
status,
registros_novos,
registros_duplicados,
created_at
`)

.order(
"created_at",
{
ascending:false
}
)

.limit(10);



if(error){

console.error(
"Erro buscando importações:",
error
);

return [];

}


return data ?? [];

}

export async function getMostAccessedFunds(){

await requireAdmin();

const supabase = getSupabaseAdmin();

const { data,error } =

await supabase
.from("acessos_fundos")
.select(
"ticker"
);



if(error){

console.error(
"Erro buscando acessos:",
error
);

return [];

}



const agrupado =
data.reduce(
(acc,item)=>{

acc[item.ticker] =
(acc[item.ticker] || 0) + 1;

return acc;

},
{} as Record<string,number>
);



return Object.entries(agrupado)

.map(([ticker,acessos])=>({

ticker,

acessos

}))

.sort(
(a,b)=>
b.acessos - a.acessos
)

.slice(0,10);

}

export async function getAdminMetrics(){

await requireAdmin();

const supabase = getSupabaseAdmin();

const [

fundos,

acessos,

importacoes,

feedbacks

] = await Promise.all([


supabase
.from("fundos")
.select(
"id",
{
count:"exact",
head:true
}
),



supabase
.from("acessos_fundos")
.select(
"id",
{
count:"exact",
head:true
}
),



supabase
.from("importacoes")
.select(
"id",
{
count:"exact",
head:true
}
),

supabase
.from("feedbacks")
.select(
"id",
{
count:"exact",
head:true
}
)

]);



return {

totalFundos:
fundos.count ?? 0,


totalAcessos:
acessos.count ?? 0,


totalImportacoes:
importacoes.count ?? 0,

totalFeedbacks:
feedbacks.count ?? 0

};

}


export async function getAdminFundos(){

await requireAdmin();

const supabase = getSupabaseAdmin();

const { data, error } = await supabase
.from("fundos")
.select("id,ticker,nome,segmento,ativo,dy_12m,pvp,numero_cotistas")
.order("ticker");

if(error){

console.error("Erro buscando fundos para o admin:", error);

throw error;

}

return (data ?? []) as Array<{
id:string;
ticker:string;
nome:string;
segmento:string | null;
ativo:boolean | null;
dy_12m:number | null;
pvp:number | null;
numero_cotistas:number | null;
}>;

}


// ---------- Resumo de usuários (fase 4) ----------


const PAGINA = 1000;

async function linhasFundoUsuario(tabela: "favoritos" | "carteira"): Promise<LinhaFundoUsuario[]> {
  const supabase = getSupabaseAdmin();
  const linhas: LinhaFundoUsuario[] = [];
  for (let inicio = 0; ; inicio += PAGINA) {
    const { data, error } = await supabase
      .from(tabela)
      .select("user_id, fundos (ticker)")
      .range(inicio, inicio + PAGINA - 1);
    if (error) throw new Error(`${tabela}: ${error.message}`);
    for (const r of data ?? []) {
      const f = Array.isArray(r.fundos) ? r.fundos[0] : r.fundos;
      if (f?.ticker) linhas.push({ user_id: r.user_id as string, ticker: f.ticker as string });
    }
    if (!data || data.length < PAGINA) return linhas;
  }
}

/** Usuários do login (Supabase Auth), favoritos e carteiras. null se algo falhar (o painel mostra o aviso). */
export async function getResumoUsuarios(): Promise<{ resumo: ResumoUsuarios | null; erro: string | null }> {
  await requireAdmin();
  const supabase = getSupabaseAdmin();

  try {
    const usuarios: UsuarioBase[] = [];
    for (let page = 1; page <= 50; page++) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: PAGINA });
      if (error) throw new Error(`Usuários: ${error.message}`);
      usuarios.push(
        ...data.users.map((u) => ({
          id: u.id,
          email: u.email ?? null,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at ?? null,
        })),
      );
      if (data.users.length < PAGINA) break;
    }

    const [favoritos, carteira] = await Promise.all([linhasFundoUsuario("favoritos"), linhasFundoUsuario("carteira")]);
    return { resumo: resumirUsuarios(usuarios, favoritos, carteira, Date.now()), erro: null };
  } catch (e) {
    console.error("Erro no resumo de usuários:", e);
    return { resumo: null, erro: e instanceof Error ? e.message : String(e) };
  }
}


/** Visitas por link de campanha (utm) nos últimos `dias` dias. */
export async function getVisitasCampanhas(dias = 30): Promise<{
  campanhas: ResumoCampanha[];
  total: number;
  erro: string | null;
}> {
  await requireAdmin();

  const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await getSupabaseAdmin()
    .from("acessos_campanhas")
    .select("utm_source, utm_campaign")
    .gte("created_at", desde)
    .limit(10000);

  if (error) {
    console.error("Erro buscando visitas de campanha:", error);
    return { campanhas: [], total: 0, erro: "Não foi possível carregar (a tabela acessos_campanhas já foi criada?)." };
  }

  const linhas = (data ?? []) as LinhaCampanha[];
  return { campanhas: resumirCampanhas(linhas), total: linhas.length, erro: null };
}
