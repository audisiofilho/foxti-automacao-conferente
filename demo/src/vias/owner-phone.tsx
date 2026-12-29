// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useMemo } from 'react';
import type { Receipt } from '../../../src/domain/receipt.ts';
import { formatMoney } from '../../../src/messages/formatting.ts';
import { summarizeForOwner } from '../../../src/reports/owner-summary.ts';
import { summaryToText } from '../../../src/reports/summary-text.ts';
import { downloadWorkbook } from '../engine/save-file.ts';
import './owner-phone.css';

interface OwnerPhoneProps {
  receipt: Receipt;
  workbook: Uint8Array;
}

/** O fim da história: o resumo no celular do dono e a planilha de verdade para baixar. */
export function OwnerPhone({ receipt, workbook }: OwnerPhoneProps) {
  const { message, summary } = useMemo(() => {
    const summarized = summarizeForOwner(receipt);
    return { summary: summarized, message: summaryToText(summarized) };
  }, [receipt]);
  const [opening = '', ...sections] = message.trim().split('\n\n');
  return (
    <section className="owner" aria-labelledby="owner-title">
      <div className="owner__text">
        <h2 id="owner-title">O dono fica sabendo na hora</h2>
        <p>
          O resumo diz quanto deu, o que chegou e o que ficou mais caro. Primeiro vem o que só ele
          pode decidir.
        </p>
        <a
          className="button button--quiet"
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
        >
          Mandar este texto no WhatsApp
        </a>
        <h2 className="owner__second">E a planilha é sua</h2>
        <p>
          É um Excel de verdade, com sete abas. Mude preço, margem ou crie colunas: na próxima nota
          o Conferente respeita o que você fez.
        </p>
        <button
          type="button"
          className="button owner__download"
          onClick={() => {
            downloadWorkbook(workbook);
          }}
        >
          Baixar o Estoque.xlsx
        </button>
      </div>
      <figure className="phone">
        <figcaption className="visually-hidden">Resumo como chega no celular do dono</figcaption>
        <div className="phone__screen" tabIndex={0} role="group" aria-label="Texto do resumo">
          <p className="phone__sender">Conferente, agora</p>
          <div className="phone__message">
            <p className="phone__opening">{opening.split('\n')[0]}</p>
            <p className="phone__total">{formatMoney(summary.total)}</p>
            {sections.map((section) => (
              <SummarySection key={section} text={section} />
            ))}
          </div>
        </div>
      </figure>
    </section>
  );
}

function SummarySection({ text }: { text: string }) {
  const [title, ...lines] = text.split('\n');
  if (lines.length === 0) return <p>{title}</p>;
  return (
    <div className="phone__section">
      <h3>{title}</h3>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line.replace(/^- /, '')}</li>
        ))}
      </ul>
    </div>
  );
}
