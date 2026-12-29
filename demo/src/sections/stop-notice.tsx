// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Explanation } from '../../../src/messages/explanation.ts';
import './stop-notice.css';

/** O mesmo texto que o programa grava ao lado do arquivo, na pasta com-problema. */
export function StopNotice({ title, reason, action }: Explanation) {
  return (
    <div className="stop">
      <h3>{title}</h3>
      <dl>
        <div>
          <dt className="caption">O que houve</dt>
          {reason.split('\n').map((line) => (
            <dd key={line}>{line}</dd>
          ))}
        </div>
        <div>
          <dt className="caption">O que fazer</dt>
          <dd>{action}</dd>
        </div>
      </dl>
    </div>
  );
}
