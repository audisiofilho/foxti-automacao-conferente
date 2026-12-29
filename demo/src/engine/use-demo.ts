// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useCallback, useEffect, useReducer } from 'react';
import type { Conference } from '../../../src/app/confer-note.ts';
import type { IsoDate } from '../../../src/domain/calendar.ts';
import { conferInDemo, openDemoStore, settingsForVisitor, type DemoStore } from './demo-store.ts';
import { purchaseNotes, type DemoNote } from './notes.ts';
import { createTimeline, stepDuration, type Timeline } from './timeline.ts';

export interface DemoState {
  today: IsoDate;
  notes: readonly DemoNote[];
  note: DemoNote;
  /** A loja antes da nota que está na mesa. */
  store: DemoStore;
  storeAfter: DemoStore;
  launchedNoteIds: ReadonlySet<string>;
  conference: Conference | null;
  timeline: Timeline;
  step: number;
}

type DemoAction =
  | { kind: 'choose'; note: DemoNote }
  | { kind: 'confer'; isInstant: boolean }
  | { kind: 'advance' }
  | { kind: 'skip' }
  | { kind: 'restart' };

export interface Demo extends DemoState {
  phase: 'waiting' | 'conferring' | 'finished';
  choose: (note: DemoNote) => void;
  confer: () => void;
  skip: () => void;
  restart: () => void;
}

export function useDemo(today: IsoDate, prefersStill: boolean): Demo {
  const [state, dispatch] = useReducer(reduce, today, openDemo);
  const { conference, timeline, step } = state;
  const isFinished = conference !== null && step >= timeline.totalSteps;

  useEffect(() => {
    if (conference === null || isFinished) return;
    const timer = setTimeout(
      () => {
        dispatch({ kind: 'advance' });
      },
      stepDuration(timeline, step),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [conference, isFinished, timeline, step]);

  const choose = useCallback((note: DemoNote) => {
    dispatch({ kind: 'choose', note });
  }, []);

  return {
    ...state,
    phase: conference === null ? 'waiting' : isFinished ? 'finished' : 'conferring',
    choose,
    confer: () => {
      dispatch({ kind: 'confer', isInstant: prefersStill });
    },
    skip: () => {
      dispatch({ kind: 'skip' });
    },
    restart: () => {
      dispatch({ kind: 'restart' });
    },
  };
}

function openDemo(today: IsoDate): DemoState {
  const notes = purchaseNotes(today);
  const [note] = notes;
  if (!note) throw new Error('A demonstração precisa de pelo menos uma nota.');
  const store = openDemoStore(today);
  return {
    today,
    notes,
    note,
    store,
    storeAfter: store,
    launchedNoteIds: new Set(),
    conference: null,
    timeline: createTimeline(0),
    step: 0,
  };
}

function reduce(state: DemoState, action: DemoAction): DemoState {
  switch (action.kind) {
    case 'choose': {
      const onTable = { ...state, note: action.note, store: state.storeAfter, step: 0 };
      // Arquivo que nem dá para ler não tem o que mostrar: vai direto para a explicação.
      return action.note.invoice ? { ...onTable, conference: null } : confer(onTable, true);
    }
    case 'confer':
      return confer(state, action.isInstant);
    case 'advance':
      return { ...state, step: state.step + 1 };
    case 'skip':
      return { ...state, step: state.timeline.totalSteps };
    case 'restart':
      return openDemo(state.today);
  }
}

function confer(state: DemoState, isInstant: boolean): DemoState {
  const { note, storeAfter: store, today } = state;
  const settings =
    note.isFromVisitor && note.invoice ? settingsForVisitor(note.invoice) : undefined;
  const { conference, storeAfter } = conferInDemo(note.content, store, today, settings);
  const isLaunched = conference.status === 'accepted';
  const timeline = createTimeline(isLaunched ? conference.receipt.items.length : 0);
  return {
    ...state,
    store,
    storeAfter,
    conference,
    timeline,
    step: isInstant || !isLaunched ? timeline.totalSteps : 0,
    launchedNoteIds: isLaunched
      ? new Set([...state.launchedNoteIds, note.id])
      : state.launchedNoteIds,
  };
}
