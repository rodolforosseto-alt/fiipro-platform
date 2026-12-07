"use client";

import { useEffect, useState } from "react";

/**
 * Campos escondidos contra robôs: "site" (pessoas não veem nem preenchem) e "inicio"
 * (quando o formulário apareceu; envio rápido demais é descartado no servidor).
 */
export function AntiRobo() {
  const [inicio, setInicio] = useState("");

  useEffect(() => {
    setInicio(String(Date.now()));
  }, []);

  return (
    <>
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Não preencha este campo
          <input type="text" name="site" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <input type="hidden" name="inicio" value={inicio} />
    </>
  );
}
