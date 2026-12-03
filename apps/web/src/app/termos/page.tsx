import Link from "next/link";
import { ArrowLeft, GraduationCap, ShieldCheck } from "lucide-react";

export default function TermosPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/periodos"
            className="flex min-h-[44px] items-center gap-2 font-bold text-slate-900 hover:text-indigo-700"
          >
            <GraduationCap className="h-6 w-6 text-indigo-600" aria-hidden="true" />
            <span className="text-base sm:text-lg">Apoio Estudantil</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/ajuda"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Guia rápido
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-indigo-600 px-3.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Entrar
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <Link
            href="/cadastro"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar ao cadastro
          </Link>
        </div>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 border-b border-slate-100 pb-5">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Versão 2026-11 · Conformidade LGPD
            </div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Termos de Uso e Política de Privacidade
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Estes termos explicam como a plataforma Apoio Estudantil funciona e como seus dados
              acadêmicos são protegidos.
            </p>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="mb-2 text-base font-bold text-slate-900">
                1. Finalidade da plataforma
              </h2>
              <p>
                A plataforma Apoio Estudantil é uma ferramenta de acompanhamento acadêmico individual
                voltada a estudantes universitários. Ela permite organizar períodos letivos,
                disciplinas, pesos de avaliações, notas, simulações de desempenho e cálculo de nota
                necessária para aprovação.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-base font-bold text-slate-900">
                2. Caráter informativo dos cálculos
              </h2>
              <p>
                Os resultados exibidos refletem exclusivamente os critérios e notas cadastrados por
                você em cada disciplina. A plataforma tem caráter auxiliar de planejamento e não
                substitui o boletim oficial, o histórico escolar ou as regras publicadas pela sua
                instituição de ensino.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-base font-bold text-slate-900">
                3. Coleta, uso e isolamento dos dados (LGPD)
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Coletamos apenas os dados necessários para identificar sua conta (nome e e-mail) e
                  armazenar seus registros acadêmicos (períodos, disciplinas, avaliações, notas e
                  histórico de alterações).
                </li>
                <li>
                  Seus dados ficam estritamente isolados na sua conta pessoal: nenhum outro
                  estudante pode visualizar, alterar ou acessar suas disciplinas ou notas.
                </li>
                <li>
                  Não comercializamos nem compartilhamos seus dados pessoais ou acadêmicos com
                  terceiros para fins publicitários.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-base font-bold text-slate-900">
                4. Seus direitos como titular dos dados
              </h2>
              <p className="mb-2">
                A qualquer momento, diretamente pela área de <strong>Perfil</strong>, você pode:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Exportar seus dados:</strong> baixar uma cópia completa dos seus períodos,
                  disciplinas, avaliações, notas e histórico de alterações.
                </li>
                <li>
                  <strong>Excluir sua conta:</strong> solicitar a remoção definitiva do seu cadastro
                  e de todos os registros acadêmicos vinculados, de forma irreversível.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="mb-2 text-base font-bold text-slate-900">
                5. Segurança da conta e responsabilidade
              </h2>
              <p>
                Sua senha é pessoal e intransferível. Utilize uma senha forte com letras e números e
                encerre sua sessão ao utilizar computadores compartilhados. Para sua proteção, o
                acesso é temporariamente bloqueado após tentativas consecutivas de senha incorreta.
              </p>
            </section>

            <section>
              <h2 className="mb-2 text-base font-bold text-slate-900">
                6. Atualizações destes termos
              </h2>
              <p>
                Eventuais atualizações relevantes nestes termos receberão um novo identificador de
                versão e serão comunicadas com transparência dentro da plataforma.
              </p>
            </section>
          </div>
        </article>
      </main>
    </div>
  );
}
