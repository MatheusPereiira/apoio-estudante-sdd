import Link from "next/link";
import { ArrowLeft, Calculator, GraduationCap, HelpCircle, Scale, Shield, Sparkles } from "lucide-react";

export default function AjudaPage() {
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
              href="/termos"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Termos e privacidade
            </Link>
            <Link
              href="/periodos"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-indigo-600 px-3.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Ir para períodos
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <Link
          href="/periodos"
          className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para a plataforma
        </Link>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            Guia Rápido e Perguntas Frequentes
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Como funcionam os cálculos das suas notas
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Entenda como a plataforma calcula médias, arredondamento, Prova Substitutiva, Exame
            Final e quanto você precisa tirar nas provas restantes.
          </p>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Calculator className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              1. Média Simples, Média Ponderada e Nota Pendente
            </h2>
            <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
              <p>
                <strong>Média Ponderada:</strong> cada avaliação tem um peso percentual (maior que
                0% até 100%). A disciplina fica completa quando a soma dos pesos atinge exatamente{" "}
                <strong>100%</strong>. Enquanto a soma for menor que 100%, a situação aparece como{" "}
                <em>Configuração incompleta</em>.
              </p>
              <p>
                <strong>Média Simples:</strong> todas as avaliações cadastradas têm o mesmo peso
                (basta ter pelo menos 1 avaliação).
              </p>
              <p>
                <strong>Nota pendente não é zero:</strong> avaliações ainda sem nota não entram na{" "}
                <strong>Média Parcial</strong> (que considera apenas o que já foi lançado). Se você
                remover uma nota lançada, ela volta a ficar pendente — não vira 0,0.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Scale className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              2. Precisão e arredondamento
            </h2>
            <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
              <p>
                Todos os cálculos intermediários são feitos com precisão exata, evitando diferenças
                de centésimos. O arredondamento acontece apenas na exibição, conforme a quantidade
                de casas decimais escolhida para a disciplina (0, 1 ou 2 casas), usando o critério
                padrão de arredondamento para cima a partir de 5 (por exemplo, 5,95 arredonda para
                6,0 com 1 casa decimal).
              </p>
              <p>
                Para a <strong>Nota Necessária</strong>, o valor exibido é sempre arredondado para
                cima de forma conservadora, garantindo que, se você tirar a nota indicada, atingirá
                a média mínima de aprovação.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-purple-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 text-lg font-bold text-slate-900">
              3. Prova Substitutiva (Sub)
            </h2>
            <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
              <p>
                Quando habilitada na disciplina e após o lançamento das avaliações regulares, a
                Prova Substitutiva substitui automaticamente a avaliação elegível que gerar o{" "}
                <strong>maior ganho real na sua média ponderada</strong>.
              </p>
              <p>
                <strong>Regra de proteção:</strong> a Prova Substitutiva nunca prejudica sua nota.
                Se a nota da substitutiva não aumentar a sua média em relação às notas originais,
                suas notas anteriores são mantidas integralmente.
              </p>
              <p className="rounded-xl bg-purple-50 p-3 text-xs text-purple-950">
                <strong>Exemplo:</strong> se P1 tem peso 40% (nota 4,0) e P2 tem peso 60% (nota
                5,0), e você tira 8,0 na Substitutiva, substituir a P2 traz ganho de +1,80 ponto na
                média, enquanto substituir a P1 traria +1,60. A plataforma escolhe automaticamente a
                P2 por ser mais vantajosa.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-orange-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 text-lg font-bold text-slate-900">4. Exame Final</h2>
            <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
              <p>
                Se a disciplina permite Exame Final e, ao término das avaliações regulares (e
                substitutiva, se houver), sua média regular ficar dentro da faixa de exame (por
                padrão, entre <strong>4,0 e 5,9</strong>), a disciplina entra na situação{" "}
                <strong>Em Exame Final</strong>.
              </p>
              <p>
                A média pós-exame é calculada como a média simples entre a sua média regular e a
                nota do exame: <strong>(Média Regular + Nota do Exame) ÷ 2</strong>. Atingindo a
                média mínima pós-exame (padrão <strong>5,0</strong>), a situação passa para{" "}
                <strong>Aprovado após exame</strong>.
              </p>
              <p className="rounded-xl bg-orange-50 p-3 text-xs text-orange-950">
                <strong>Exemplo:</strong> com média regular 4,6 e meta pós-exame 5,0, você precisa
                tirar <strong>5,4</strong> no Exame Final para ser aprovado.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Sparkles className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              5. Simulador &ldquo;E se?&rdquo; e Prévia de Critérios
            </h2>
            <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
              <p>
                Na aba <strong>Simulador &ldquo;E se?&rdquo;</strong> dentro de cada disciplina,
                você pode testar combinações de notas hipotéticas para provas futuras, substitutiva
                ou exame final sem alterar suas notas reais.
              </p>
              <p>
                Ao usar o botão <strong>Editar critérios</strong>, você também pode clicar em{" "}
                <strong>Ver prévia do impacto</strong> para comparar sua média e situação{" "}
                <em>Antes vs. Depois</em> antes de confirmar qualquer mudança nas regras da
                disciplina.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Shield className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              6. Histórico de alterações e Privacidade
            </h2>
            <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
              <p>
                Toda vez que você lança, altera ou remove uma nota, um registro permanente é salvo
                na aba <strong>Histórico Imutável</strong> da disciplina, permitindo acompanhar
                todas as mudanças com data.
              </p>
              <p>
                Para exportar todos os seus dados ou excluir sua conta definitivamente, acesse{" "}
                <Link href="/perfil" className="font-semibold text-indigo-700 hover:underline">
                  Perfil e Privacidade
                </Link>{" "}
                ou leia os{" "}
                <Link href="/termos" className="font-semibold text-indigo-700 hover:underline">
                  Termos de Uso e Política de Privacidade
                </Link>
                .
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
