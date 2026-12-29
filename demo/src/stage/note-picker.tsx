// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { DemoNote } from '../engine/notes.ts';
import './note-picker.css';

interface NotePickerProps {
  notes: readonly DemoNote[];
  current: DemoNote;
  launchedNoteIds: ReadonlySet<string>;
  isDisabled: boolean;
  onChoose: (note: DemoNote) => void;
}

/** As notas que chegaram, como abas de fichário presas no alto da folha. */
export function NotePicker(props: NotePickerProps) {
  const { notes, current, launchedNoteIds, isDisabled, onChoose } = props;
  const shown = current.isFromVisitor ? [...notes, current] : notes;
  return (
    <div className="picker" role="group" aria-label="Notas que chegaram">
      {shown.map((note) => (
        <button
          key={note.id}
          type="button"
          className="picker__tab"
          aria-pressed={note.id === current.id}
          disabled={isDisabled}
          onClick={() => {
            onChoose(note);
          }}
        >
          {note.title}
          {launchedNoteIds.has(note.id) && (
            <span className="picker__done">
              <span className="visually-hidden">, já conferida</span>
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
