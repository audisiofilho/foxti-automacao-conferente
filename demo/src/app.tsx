// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { today as todayAt } from '../../src/app/clock.ts';
import { supplierName } from '../../src/domain/invoice.ts';
import { explainProblem } from '../../src/messages/explain-problem.ts';
import { SAMPLE_STORE_NAME } from '../../src/sample-store/catalog.ts';
import { isClosingDone } from './engine/timeline.ts';
import { useDemo } from './engine/use-demo.ts';
import { useMeasuredHeight } from './engine/use-measured-height.ts';
import { NARROW_SCREEN, PREFERS_STILL, useMedia } from './engine/use-media.ts';
import { noteFromFile } from './engine/notes.ts';
import { HardCases } from './sections/hard-cases.tsx';
import { StopNotice } from './sections/stop-notice.tsx';
import { StoreComputer } from './sections/store-computer.tsx';
import { InvoicePaper } from './stage/invoice-paper.tsx';
import { NotePicker } from './stage/note-picker.tsx';
import { OwnInvoice } from './stage/own-invoice.tsx';
import { ReceiptStub } from './stage/receipt-stub.tsx';
import { Stamp } from './stage/stamp.tsx';
import { BillsVia } from './vias/bills-via.tsx';
import { OwnerPhone } from './vias/owner-phone.tsx';
import { PricesVia } from './vias/prices-via.tsx';
import { StockVia } from './vias/stock-via.tsx';
import './app.css';
import './vias/vias.css';

export function App() {
  const today = useMemo(() => todayAt(), []);
  const prefersStill = useMedia(PREFERS_STILL);
  const demo = useDemo(today, prefersStill);
  const { note, conference, phase, timeline, step } = demo;
  const viasRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const noteRef = useMeasuredHeight('--note-height');

  const receipt = conference?.status === 'accepted' ? conference.receipt : null;
  const explanation = conference?.status === 'stopped' ? explainProblem(conference.problem) : null;
  const isFinished = phase === 'finished';
  const launchedNoteIds = withoutCurrent(demo.launchedNoteIds, isFinished ? null : note.id);
  const isStamped = isFinished || isClosingDone(timeline, step + 1, 'stamp');
  const nextNote = demo.notes.find((candidate) => !demo.launchedNoteIds.has(candidate.id));
  const behavior: ScrollBehavior = prefersStill ? 'auto' : 'smooth';

  const showStage = (): void => {
    stageRef.current?.scrollIntoView({ block: 'start', behavior });
  };
  const { choose } = demo;
  const openFile = useCallback(
    (file: File) => {
      void noteFromFile(file).then(choose);
    },
    [choose],
  );

  useEffect(() => {
    const isNarrow = window.matchMedia(NARROW_SCREEN).matches;
    if (isFinished && isNarrow) viasRef.current?.scrollIntoView({ block: 'start', behavior });
  }, [isFinished, behavior]);

  return (
    <>
      <div className="stage" ref={stageRef}>
        <div className="stage__note" ref={noteRef}>
          <NotePicker
            notes={demo.notes}
            current={note}
            launchedNoteIds={launchedNoteIds}
            isDisabled={phase === 'conferring'}
            onChoose={demo.choose}
          />
          {note.invoice && (
            <InvoicePaper
              key={note.id}
              invoice={note.invoice}
              received={receipt?.items ?? []}
              timeline={timeline}
              step={step}
              isConferring={phase === 'conferring'}
              stamp={
                conference &&
                isStamped && (
                  <Stamp
                    text={receipt ? 'CONFERIDO' : 'NÃO ENTROU'}
                    storeName={SAMPLE_STORE_NAME}
                    date={today}
                  />
                )
              }
            >
              <ReceiptStub
                supplier={supplierName(note.invoice.issuer)}
                today={today}
                phase={phase}
                isAccepted={receipt !== null}
                onConfer={() => {
                  showStage();
                  demo.confer();
                }}
                onSkip={demo.skip}
                onNext={
                  nextNote
                    ? () => {
                        demo.choose(nextNote);
                        showStage();
                      }
                    : null
                }
              />
            </InvoicePaper>
          )}
          {phase === 'waiting' && (
            <div className="stage__copies" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          )}
          <OwnInvoice isDisabled={phase === 'conferring'} onFile={openFile}>
            {launchedNoteIds.size > 0 && phase !== 'conferring' && (
              <button type="button" className="link-button" onClick={demo.restart}>
                Começar de novo
              </button>
            )}
          </OwnInvoice>
        </div>
        <div className="stage__vias" data-phase={phase} ref={viasRef}>
          {explanation && isFinished ? (
            <div className="stage__stop paper torn" role="status">
              <StopNotice {...explanation} />
            </div>
          ) : (
            <div className="via-slot via-slot--stock">
              <StockVia store={demo.store.state} receipt={receipt} itemsDone={step} />
            </div>
          )}
          {receipt && isFinished && (
            <>
              {receipt.bills.length > 0 && (
                <div className="via-slot">
                  <BillsVia bills={demo.storeAfter.bills} newBills={receipt.bills} today={today} />
                </div>
              )}
              <div className="via-slot">
                <PricesVia receipt={receipt} today={today} />
              </div>
            </>
          )}
        </div>
      </div>
      {receipt && isFinished && (
        <OwnerPhone receipt={receipt} workbook={demo.storeAfter.workbook} />
      )}
      <HardCases today={today} />
      <StoreComputer />
    </>
  );
}

/** Enquanto a caneta anda, a nota da mesa ainda não ganhou o tique na aba. */
function withoutCurrent(ids: ReadonlySet<string>, current: string | null): ReadonlySet<string> {
  return current === null ? ids : new Set([...ids].filter((id) => id !== current));
}
