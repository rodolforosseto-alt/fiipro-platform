"use client";

import { useState } from "react";

import { formatDecimal, formatDividend } from "@/lib/format";

import { calculateSnowball } from "../services/calculator.service";

import { CalculatorResult } from "../types/calculator";

import { SnowballResult } from "./SnowballResult";


interface Props {
  ticker: string;
  cotacao: number;
  dividendo: number;
}


/**
 * Aceita "1.234,56", "1234,56" e "9.85". Com `milhar`, "1.000" vira mil (use em cotas e aportes,
 * não em preço e dividendo, onde "1.095" pode ser decimal). Vazio ou inválido vira 0.
 */
function parseNumero(texto: string, milhar = false): number {
  const limpo = texto.trim().replace(/^R\$\s*/, "");
  if (!limpo) return 0;
  const soMilhar = milhar && /^[1-9]\d{0,2}(\.\d{3})+$/.test(limpo);
  const normalizado = limpo.includes(",") || soMilhar
    ? limpo.replace(/\./g, "").replace(",", ".")
    : limpo;
  const n = Number(normalizado);
  return Number.isFinite(n) && n > 0 ? n : 0;
}


function paraCampo(valor: number): string {
  return Number.isFinite(valor) && valor > 0
    ? String(valor).replace(".", ",")
    : "";
}


export function CalculatorForm({
  ticker,
  cotacao,
  dividendo,
}: Props) {

  const [quantidade, setQuantidade] = useState("100");
  const [aporte, setAporte] = useState("300");
  const [cotacaoCampo, setCotacaoCampo] = useState(paraCampo(cotacao));
  const [dividendoCampo, setDividendoCampo] = useState(paraCampo(dividendo));
  const [reinvestir, setReinvestir] = useState(true);

  const [result, setResult] =
    useState<CalculatorResult | null>(null);


  function handleCalculate() {
    setResult(
      calculateSnowball({
        quantidade: Math.floor(parseNumero(quantidade, true)),
        aporteMensal: parseNumero(aporte, true),
        cotacao: parseNumero(cotacaoCampo),
        dividendo: parseNumero(dividendoCampo),
        reinvestir,
      })
    );
  }


  const inputClass = "w-full rounded-lg border p-3";


  return (

    <div>

      <div className="rounded-xl border bg-white p-6">

        <h2 className="text-xl font-bold">
          {ticker}
        </h2>


        <div className="mt-6 grid gap-4 md:grid-cols-2">

          <div>
            <p className="text-sm text-gray-500">
              Cotação atual
            </p>
            <strong>
              R$ {formatDecimal(cotacao)}
            </strong>
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Último dividendo
            </p>
            <strong className="text-brand">
              R$ {formatDividend(dividendo)}
            </strong>
          </div>

        </div>


        <div className="mt-6 grid gap-4 md:grid-cols-2">

          <div>
            <label htmlFor="quantidade" className="mb-2 block font-medium">
              Quantas cotas você já tem
            </label>
            <input
              id="quantidade"
              type="text"
              inputMode="numeric"
              value={quantidade}
              onChange={(event) => setQuantidade(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="aporte" className="mb-2 block font-medium">
              Quanto você investe por mês (R$)
            </label>
            <input
              id="aporte"
              type="text"
              inputMode="decimal"
              value={aporte}
              onChange={(event) => setAporte(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="cotacao" className="mb-2 block font-medium">
              Preço da cota na simulação (R$)
            </label>
            <input
              id="cotacao"
              type="text"
              inputMode="decimal"
              value={cotacaoCampo}
              onChange={(event) => setCotacaoCampo(event.target.value)}
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gray-500">
              Começa com a cotação atual. Você pode testar outros valores.
            </p>
          </div>

          <div>
            <label htmlFor="dividendo" className="mb-2 block font-medium">
              Dividendo mensal por cota (R$)
            </label>
            <input
              id="dividendo"
              type="text"
              inputMode="decimal"
              value={dividendoCampo}
              onChange={(event) => setDividendoCampo(event.target.value)}
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gray-500">
              Começa com o último dividendo pago. Dividendos mudam mês a mês.
            </p>
          </div>

        </div>


        <label className="mt-6 flex items-start gap-3">
          <input
            type="checkbox"
            checked={reinvestir}
            onChange={(event) => setReinvestir(event.target.checked)}
            className="mt-1 h-4 w-4 accent-brand"
          />
          <span>
            <span className="font-medium">Reinvestir os dividendos</span>
            <span className="block text-sm text-gray-500">
              Os dividendos de cada mês, somados ao aporte, compram novas cotas.
            </span>
          </span>
        </label>


        <button
          onClick={handleCalculate}
          className="mt-6 rounded-lg bg-brand px-6 py-3 font-semibold text-white"
        >
          Calcular minha bola de neve
        </button>

      </div>


      {result && (
        <SnowballResult result={result} />
      )}

    </div>

  );
}
