import { Card } from "@/components/ui/Card";
import { InfoTip } from "@/components/finance/InfoTip";
import { notaDoIndicador, type ChaveIndicador } from "@/lib/glossario";

interface Props {
  title: string;
  value: string;
  description?: string;
  /** Liga o "?" com a explicação do indicador. */
  info?: ChaveIndicador;
  /** Valor numérico bruto, para a nota quando o número foge do comum. */
  raw?: number | string | null;
}

export function MetricCard({ title, value, description, info, raw }: Props) {
  const nota = info ? notaDoIndicador(info, raw) : null;

  return (
    <Card>
      <p className="text-sm text-gray-500">{title}</p>

      <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>

      {description && <p className="mt-2 text-sm text-gray-500">{description}</p>}

      {nota && (
        <p
          className={`mt-3 rounded-md px-3 py-2 text-xs ${
            nota.nivel === "atencao" ? "bg-amber-50 text-amber-900" : "bg-surface text-muted"
          }`}
        >
          {nota.texto}
        </p>
      )}

      {info && <InfoTip chave={info} />}
    </Card>
  );
}
