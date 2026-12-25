const FIRST_NOTE = 60; // C4
const LAST_NOTE = 83; // B5
const BLACK_NOTES = new Set([1, 3, 6, 8, 10]);

function getNoteName(midi) {
    const names = [
        "C", "C♯", "D", "D♯", "E", "F",
        "F♯", "G", "G♯", "A", "A♯", "B",
    ];

    return names[midi % 12];
}

export default function PianoKeyboard({
    selectedNotes = [],
    onNoteToggle,
    disabled = false,
}) {
    const notes = Array.from(
        { length: LAST_NOTE - FIRST_NOTE + 1 },
        (_, index) => FIRST_NOTE + index
    );

    const whiteNotes = notes.filter(
        (note) => !BLACK_NOTES.has(note % 12)
    );

    return (
        <div className="piano-keyboard" aria-label="Two octave piano keyboard">
            <div className="piano-white-keys">
                {whiteNotes.map((note) => (
                    <button
                        key={note}
                        type="button"
                        className={`piano-key piano-white-key ${
                            selectedNotes.includes(note) ? "selected" : ""
                        }`}
                        onClick={() => onNoteToggle(note)}
                        disabled={disabled}
                        aria-label={`${getNoteName(note)}${Math.floor(note / 12) - 1}`}
                        aria-pressed={selectedNotes.includes(note)}
                    >
                        <span>{getNoteName(note)}</span>
                    </button>
                ))}
            </div>

            <div className="piano-black-keys">
                {notes
                    .filter((note) => BLACK_NOTES.has(note % 12))
                    .map((note) => {
                        // Positioning each black key between its neighboring white keys.
                        const precedingWhiteKeys = whiteNotes.filter(
                            (whiteNote) => whiteNote < note
                        ).length;

                        const left = `${
                            (precedingWhiteKeys / whiteNotes.length) * 100
                        }%`;

                        return (
                            <button
                                key={note}
                                type="button"
                                className={`piano-key piano-black-key ${
                                    selectedNotes.includes(note) ? "selected" : ""
                                }`}
                                style={{ left }}
                                onClick={() => onNoteToggle(note)}
                                disabled={disabled}
                                aria-label={`${getNoteName(note)}${Math.floor(note / 12) - 1}`}
                                aria-pressed={selectedNotes.includes(note)}
                            />
                        );
                    })}
            </div>
        </div>
    );
}