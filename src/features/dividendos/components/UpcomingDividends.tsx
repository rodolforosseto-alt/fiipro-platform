import { Container } from "@/components/ui/Container";
import { UpcomingDividendo } from "../types/upcoming-dividendo";
import { UpcomingDividendsTable } from "./UpcomingDividendsTable";

interface Props {
  dividendos: UpcomingDividendo[];
}

export function UpcomingDividends({ dividendos }: Props) {
  return (
    <section id="proximos-dividendos" className="pt-16">
      <Container>
        <h2 className="font-display text-5xl uppercase leading-none tracking-wide text-ink">Próximos dividendos</h2>

        <p className="mt-3 max-w-2xl text-muted">
          Próximo pagamento já anunciado de cada fundo, do mais próximo ao mais distante. Valores por cota, como
          divulgados pelo administrador.
        </p>

        {dividendos.length === 0 ? (
          <p className="mt-6 rounded-xl border border-line p-6 text-muted">Nenhum dividendo próximo cadastrado.</p>
        ) : (
          <UpcomingDividendsTable dividendos={dividendos} />
        )}
      </Container>
    </section>
  );
}
