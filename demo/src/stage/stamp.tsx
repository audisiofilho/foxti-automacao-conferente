// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { formatDate, type IsoDate } from '../../../src/domain/calendar.ts';

const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

interface StampProps {
  text: 'CONFERIDO' | 'NÃO ENTROU';
  storeName: string;
  date: IsoDate;
}

/** O carimbo de borracha, com a falha de tinta que todo carimbo tem. */
export function Stamp({ text, storeName, date }: StampProps) {
  const [year, month, day] = date.split('-');
  const stampedDate = `${day ?? ''} ${MONTHS[Number(month) - 1] ?? ''} ${year ?? ''}`;
  return (
    <svg
      className="stamp"
      viewBox="0 0 300 132"
      role="img"
      aria-label={`Carimbo: ${text.toLowerCase()} em ${formatDate(date)}`}
    >
      <defs>
        <filter id="worn-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.9" result="gaps" />
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="9" />
          <feDisplacementMap in="SourceGraphic" scale="2.4" result="uneven" />
          <feComposite in="uneven" in2="gaps" operator="in" />
        </filter>
      </defs>
      <g filter="url(#worn-ink)">
        <rect x="4" y="4" width="292" height="124" rx="12" fill="none" strokeWidth="6" />
        <rect x="13" y="13" width="274" height="106" rx="6" fill="none" strokeWidth="1.6" />
        <text x="150" y="37" className="stamp__small" textLength="180">
          {storeName.toUpperCase()}
        </text>
        <text
          x="150"
          y="83"
          className="stamp__word"
          textLength="246"
          lengthAdjust="spacingAndGlyphs"
        >
          {text}
        </text>
        <text x="150" y="109" className="stamp__date" textLength="150">
          {stampedDate}
        </text>
      </g>
    </svg>
  );
}
