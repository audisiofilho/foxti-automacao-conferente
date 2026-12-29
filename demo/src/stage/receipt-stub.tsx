// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { formatDate, type IsoDate } from '../../../src/domain/calendar.ts';
import './receipt-stub.css';

interface ReceiptStubProps {
  supplier: string;
  today: IsoDate;
  phase: 'waiting' | 'conferring' | 'finished';
  isAccepted: boolean;
  onConfer: () => void;
  onSkip: () => void;
  onNext: (() => void) | null;
}

/** O canhoto: a tira que se assina para dizer que a mercadoria chegou. Aqui ela é o botão. */
export function ReceiptStub(props: ReceiptStubProps) {
  const { supplier, today, phase, isAccepted, onConfer, onSkip, onNext } = props;
  return (
    <footer className="stub">
      <p className="stub__text">
        {phase === 'finished' && !isAccepted
          ? 'Esta nota não entrou. A explicação está logo abaixo.'
          : `Recebemos de ${supplier} os produtos desta nota.`}
      </p>
      <p className="stub__date">
        <span className="caption">Data do recebimento</span>
        <span className="data">{formatDate(today)}</span>
      </p>
      {phase === 'waiting' && (
        <button type="button" className="button button--pen" onClick={onConfer}>
          Conferir a nota
        </button>
      )}
      {phase === 'conferring' && (
        <button type="button" className="button button--quiet" onClick={onSkip}>
          Pular a animação
        </button>
      )}
      {phase === 'finished' && onNext && (
        <button type="button" className="button" onClick={onNext}>
          Pegar outra nota
        </button>
      )}
    </footer>
  );
}
