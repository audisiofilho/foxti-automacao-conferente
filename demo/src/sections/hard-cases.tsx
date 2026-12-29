// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useMemo, useState } from 'react';
import type { IsoDate } from '../../../src/domain/calendar.ts';
import { explainProblem } from '../../../src/messages/explain-problem.ts';
import type { Explanation } from '../../../src/messages/explanation.ts';
import { SAMPLE_STORE_NAME } from '../../../src/sample-store/catalog.ts';
import type { SampleNoteId } from '../../../src/sample-store/sample-notes.ts';
import { conferInDemo, openDemoStore } from '../engine/demo-store.ts';
import { sampleContent } from '../engine/notes.ts';
import { Stamp } from '../stage/stamp.tsx';
import { StopNotice } from './stop-notice.tsx';
import './hard-cases.css';

interface HardCase {
  question: string;
  /** Nota que é conferida de verdade, ou a explicação do que acontece fora do navegador. */
  answer: SampleNoteId | Explanation;
}

const CASES: readonly HardCase[] = [
  { question: 'A mesma nota chega duas vezes', answer: 'repeated' },
  { question: 'A nota é de outra loja', answer: 'other-store' },
  { question: 'A caixa não diz quantas unidades traz', answer: 'unexplained-box' },
  { question: 'É devolução, não é compra', answer: 'return' },
  { question: 'A nota não tem autorização', answer: 'not-authorized' },
  { question: 'O arquivo veio cortado', answer: 'damaged' },
  {
    question: 'A planilha está aberta no Excel',
    answer: {
      title: 'O Conferente espera',
      reason:
        'O Windows não deixa dois programas gravarem no mesmo arquivo. Ele avisa na tela e guarda a nota na fila.',
      action: 'Salve e feche a planilha. A nota entra sozinha, em alguns segundos.',
    },
  },
  {
    question: 'Falta luz no meio',
    answer: {
      title: 'Nada se perde',
      reason:
        'A planilha é trocada de uma vez: ou está lá a de antes, ou a nova. Nunca um pedaço de cada.',
      action:
        'Ligue o computador e abra de novo. O Conferente termina a nota que ficou pela metade.',
    },
  },
];

export function HardCases({ today }: { today: IsoDate }) {
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  const store = useMemo(() => {
    // A nota repetida só é repetida se a primeira já tiver entrado.
    const empty = openDemoStore(today);
    return conferInDemo(sampleContent('groceries', today), empty, today).storeAfter;
  }, [today]);

  const explain = (answer: HardCase['answer']): Explanation | null => {
    if (typeof answer !== 'string') return answer;
    const { conference } = conferInDemo(sampleContent(answer, today), store, today);
    return conference.status === 'stopped' ? explainProblem(conference.problem) : null;
  };

  return (
    <section className="cases" aria-labelledby="cases-title">
      <div className="cases__text">
        <h2 id="cases-title">E quando a nota vem com problema?</h2>
        <p>
          Ele para, não mexe no estoque e diz em português o que fazer. Toque em um caso para ver a
          resposta do programa.
        </p>
      </div>
      <ul className="cases__list">
        {CASES.map(({ question, answer }, index) => {
          const isOpen = openQuestion === question;
          const explanation = isOpen ? explain(answer) : null;
          const answerId = `case-${index}`;
          return (
            <li key={question}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  onClick={() => {
                    setOpenQuestion(isOpen ? null : question);
                  }}
                >
                  {question}
                </button>
              </h3>
              <div id={answerId} hidden={!isOpen}>
                {explanation && (
                  <div className="cases__answer paper">
                    <StopNotice {...explanation} />
                    {typeof answer === 'string' && (
                      <Stamp text="NÃO ENTROU" storeName={SAMPLE_STORE_NAME} date={today} />
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
