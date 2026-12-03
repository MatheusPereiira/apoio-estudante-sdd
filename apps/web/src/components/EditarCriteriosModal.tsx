"use client";

import { useEffect, useState } from "react";
import type { Desempenho } from "@app/domain";
import { ArrowRight, CheckCircle2, Eye, X } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch } from "@/lib/client";
import { formatNotaPtBr, parseNotaInputPtBr } from "@/lib/format";

export interface DisciplinaCriteriosData {
  id: string;
  nome: string;
  codigo: string | null;
  metodoCalculo: "SIMPLES" | "PONDERADA";
  notaMinimaAprovacao: number;
  casasDecimais: 0 | 1 | 2;
  permiteSubstitutiva: boolean;
  permiteExameFinal: boolean;
  notaMinimaExame: number;
  mediaAprovacaoExame: number;
  versao: number;
}

interface PreviaResposta {
  desempenhoAtual: Desempenho;
  desempenhoNovo: Desempenho;
}

function getNotaNecessariaResumo(d: Desempenho, casas: 0 | 1 | 2): string {
  if (d.exameFinal.elegivel && d.exameFinal.notaNecessariaExame !== null) {
    return `${formatNotaPtBr(d.exameFinal.notaNecessariaExame, casas)} (exame)`;
  }
  if (d.notaNecessaria.status === "NECESSARIA" && d.notaNecessaria.valor !== null) {
    return formatNotaPtBr(d.notaNecessaria.valor, casas);
  }
  if (d.notaNecessaria.status === "JA_ATINGIDO") {
    return "Meta atingida";
  }
  if (d.notaNecessaria.status === "INVIAVEL") {
    return "Inviável";
  }
  return "—";
}

export function EditarCriteriosModal({
  disciplina,
  onClose,
  onSaved,
}: {
  disciplina: DisciplinaCriteriosData;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const [nome, setNome] = useState(disciplina.nome);
  const [codigo, setCodigo] = useState(disciplina.codigo ?? "");
  const [metodoCalculo, setMetodoCalculo] = useState<"SIMPLES" | "PONDERADA">(
    disciplina.metodoCalculo
  );
  const [notaMinimaAprovacao, setNotaMinimaAprovacao] = useState(
    formatNotaPtBr(disciplina.notaMinimaAprovacao, 1)
  );
  const [casasDecimais, setCasasDecimais] = useState<0 | 1 | 2>(disciplina.casasDecimais);
  const [permiteSubstitutiva, setPermiteSubstitutiva] = useState(disciplina.permiteSubstitutiva);
  const [permiteExameFinal, setPermiteExameFinal] = useState(disciplina.permiteExameFinal);
  const [notaMinimaExame, setNotaMinimaExame] = useState(
    formatNotaPtBr(disciplina.notaMinimaExame, 1)
  );
  const [mediaAprovacaoExame, setMediaAprovacaoExame] = useState(
    formatNotaPtBr(disciplina.mediaAprovacaoExame, 1)
  );

  const [previa, setPrevia] = useState<PreviaResposta | null>(null);
  const [loadingPrevia, setLoadingPrevia] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function montarPayloadValidado() {
    const nomeTrim = nome.trim();
    if (!nomeTrim) {
      setErro("Informe o nome da disciplina.");
      return null;
    }

    const minAprov = parseNotaInputPtBr(notaMinimaAprovacao);
    const minExame = parseNotaInputPtBr(notaMinimaExame);
    const mediaExame = parseNotaInputPtBr(mediaAprovacaoExame);

    if (minAprov === null) {
      setErro("Informe uma nota mínima de aprovação válida (0 a 10).");
      return null;
    }
    if (minExame === null) {
      setErro("Informe uma nota mínima de exame válida (0 a 10).");
      return null;
    }
    if (mediaExame === null) {
      setErro("Informe uma média de aprovação no exame válida (0 a 10).");
      return null;
    }
    if (minExame > minAprov) {
      setErro("A nota mínima para exame não pode ser maior que a nota mínima de aprovação.");
      return null;
    }

    return {
      nome: nomeTrim,
      codigo: codigo.trim() ? codigo.trim() : null,
      metodoCalculo,
      notaMinimaAprovacao: minAprov,
      casasDecimais,
      permiteSubstitutiva,
      permiteExameFinal,
      notaMinimaExame: minExame,
      mediaAprovacaoExame: mediaExame,
    };
  }

  async function gerarPrevia() {
    setErro(null);
    const payload = montarPayloadValidado();
    if (!payload) return;

    setLoadingPrevia(true);
    try {
      const res = await apiFetch<PreviaResposta>(
        `/api/v1/disciplinas/${disciplina.id}/previa-criterios`,
        {
          method: "POST",
          body: JSON.stringify({
            metodoCalculo: payload.metodoCalculo,
            notaMinimaAprovacao: payload.notaMinimaAprovacao,
            casasDecimais: payload.casasDecimais,
            permiteSubstitutiva: payload.permiteSubstitutiva,
            permiteExameFinal: payload.permiteExameFinal,
            notaMinimaExame: payload.notaMinimaExame,
            mediaAprovacaoExame: payload.mediaAprovacaoExame,
          }),
        }
      );
      setPrevia(res);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível gerar a prévia.");
    } finally {
      setLoadingPrevia(false);
    }
  }

  async function confirmarSalvamento(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const payload = montarPayloadValidado();
    if (!payload) return;

    setSalvando(true);
    try {
      await apiFetch(`/api/v1/disciplinas/${disciplina.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...payload,
          versao: disciplina.versao,
          confirmar: true,
        }),
      });
      await onSaved();
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar os critérios.");
    } finally {
      setSalvando(false);
    }
  }

  function limparPreviaAoAlterar() {
    if (previa) setPrevia(null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editar-criterios-titulo"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 id="editar-criterios-titulo" className="text-lg font-bold text-slate-900">
              Editar critérios da disciplina
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Visualize o impacto na média e na situação antes de confirmar as alterações.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de edição de critérios"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={confirmarSalvamento} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Nome da disciplina
              </span>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Código (opcional)
              </span>
              <input
                type="text"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="Ex.: MAT101"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Método de cálculo
              </span>
              <select
                value={metodoCalculo}
                onChange={(e) => {
                  setMetodoCalculo(e.target.value as "SIMPLES" | "PONDERADA");
                  limparPreviaAoAlterar();
                }}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <option value="PONDERADA">Média Ponderada</option>
                <option value="SIMPLES">Média Simples</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Nota mínima para aprovação
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={notaMinimaAprovacao}
                onChange={(e) => {
                  setNotaMinimaAprovacao(e.target.value);
                  limparPreviaAoAlterar();
                }}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Casas decimais
              </span>
              <select
                value={casasDecimais}
                onChange={(e) => {
                  setCasasDecimais(Number(e.target.value) as 0 | 1 | 2);
                  limparPreviaAoAlterar();
                }}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <option value={0}>0 casas (inteiro)</option>
                <option value={1}>1 casa (ex.: 6,5)</option>
                <option value={2}>2 casas (ex.: 6,50)</option>
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
            <label className="flex min-h-[36px] items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={permiteSubstitutiva}
                onChange={(e) => {
                  setPermiteSubstitutiva(e.target.checked);
                  limparPreviaAoAlterar();
                }}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Permitir Prova Substitutiva
            </label>

            <label className="flex min-h-[36px] items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={permiteExameFinal}
                onChange={(e) => {
                  setPermiteExameFinal(e.target.checked);
                  limparPreviaAoAlterar();
                }}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Permitir Exame Final
            </label>

            {permiteExameFinal && (
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Nota mínima para ir a exame
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={notaMinimaExame}
                    onChange={(e) => {
                      setNotaMinimaExame(e.target.value);
                      limparPreviaAoAlterar();
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Média mínima após o exame
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={mediaAprovacaoExame}
                    onChange={(e) => {
                      setMediaAprovacaoExame(e.target.value);
                      limparPreviaAoAlterar();
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </label>
              </div>
            )}
          </div>

          {previa && (
            <section
              aria-label="Prévia do impacto da alteração"
              className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4"
            >
              <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-indigo-950">
                <Eye className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                Comparativo: Antes vs. Depois
              </h3>
              <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Antes
                  </p>
                  <StatusBadge situacao={previa.desempenhoAtual.situacao} />
                  <dl className="mt-2.5 space-y-1 text-xs text-slate-700">
                    <div className="flex justify-between">
                      <dt>Média parcial:</dt>
                      <dd className="font-semibold">
                        {formatNotaPtBr(
                          previa.desempenhoAtual.mediaParcial,
                          disciplina.casasDecimais
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Média final:</dt>
                      <dd className="font-semibold">
                        {formatNotaPtBr(
                          previa.desempenhoAtual.mediaFinal,
                          disciplina.casasDecimais
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Nota necessária:</dt>
                      <dd className="font-semibold">
                        {getNotaNecessariaResumo(previa.desempenhoAtual, disciplina.casasDecimais)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="hidden justify-center sm:flex" aria-hidden="true">
                  <ArrowRight className="h-5 w-5 text-indigo-600" />
                </div>

                <div className="rounded-xl border border-indigo-300 bg-white p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                    Depois
                  </p>
                  <StatusBadge situacao={previa.desempenhoNovo.situacao} />
                  <dl className="mt-2.5 space-y-1 text-xs text-slate-700">
                    <div className="flex justify-between">
                      <dt>Média parcial:</dt>
                      <dd className="font-semibold text-indigo-900">
                        {formatNotaPtBr(previa.desempenhoNovo.mediaParcial, casasDecimais)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Média final:</dt>
                      <dd className="font-semibold text-indigo-900">
                        {formatNotaPtBr(previa.desempenhoNovo.mediaFinal, casasDecimais)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Nota necessária:</dt>
                      <dd className="font-semibold text-indigo-900">
                        {getNotaNecessariaResumo(previa.desempenhoNovo, casasDecimais)}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>
          )}

          {erro && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">
              {erro}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={gerarPrevia}
              disabled={loadingPrevia || salvando}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-4 text-sm font-semibold text-indigo-800 hover:bg-indigo-100 disabled:opacity-60"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              {loadingPrevia ? "Calculando prévia..." : "Ver prévia do impacto"}
            </button>
            <button
              type="submit"
              disabled={salvando || loadingPrevia}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {salvando ? "Salvando..." : "Confirmar e salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
