import { useRef, useState } from "react";
import PianoKeyboard from "./PianoKeyboard.jsx";
import "./music.css";

const NOTE_NAMES = [
    "C", "C♯", "D", "D♯", "E", "F",
    "F♯", "G", "G♯", "A", "A♯", "B",
];

const CHORD_TYPES = [
    { name: "major", suffix: "", intervals: [0, 4, 7] },
    { name: "minor", suffix: "m", intervals: [0, 3, 7] },
    { name: "diminished", suffix: "dim", intervals: [0, 3, 6] },
    { name: "augmented", suffix: "aug", intervals: [0, 4, 8] },
    { name: "suspended 2nd", suffix: "sus2", intervals: [0, 2, 7] },
    { name: "suspended 4th", suffix: "sus4", intervals: [0, 5, 7] },
    { name: "major 7th", suffix: "maj7", intervals: [0, 4, 7, 11] },
    { name: "minor 7th", suffix: "m7", intervals: [0, 3, 7, 10] },
];

function createChord() {
    const root = Math.floor(Math.random() * 12);
    const type = CHORD_TYPES[
        Math.floor(Math.random() * CHORD_TYPES.length)
    ];

    // Keeping the root in octave four and placing chord tones above it.
    const rootMidi = 60 + root;
    const notes = type.intervals.map((interval) => rootMidi + interval);

    return {
        name: `${NOTE_NAMES[root]}${type.suffix}`,
        type: type.name,
        notes,
    };
}

function midiToFrequency(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
}

function midiToName(midi) {
    const note = NOTE_NAMES[midi % 12];
    const octave = Math.floor(midi / 12) - 1;

    return `${note}${octave}`;
}

function sameNotes(first, second) {
    if (first.length !== second.length) return false;

    const sortedFirst = [...first].sort((a, b) => a - b);
    const sortedSecond = [...second].sort((a, b) => a - b);

    return sortedFirst.every((note, index) => note === sortedSecond[index]);
}

export default function MusicPage() {
    const [chord, setChord] = useState(createChord);
    const [selectedNotes, setSelectedNotes] = useState([]);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [feedback, setFeedback] = useState(
        "Select the notes that make up this chord."
    );
    const [answered, setAnswered] = useState(false);

    const audioContextRef = useRef(null);

    // Creating or reusing the browser audio context for piano playback.
    async function getAudioContext() {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            setFeedback("Audio playback is not supported in this browser.");
            return null;
        }

        if (!audioContextRef.current) {
            audioContextRef.current = new AudioContextClass();
        }

        await audioContextRef.current.resume();
        return audioContextRef.current;
    }

    // Playing one or more notes with a short, piano-like synthesized tone.
    async function playNotes(notes) {
        const context = await getAudioContext();
        if (!context) return;

        const now = context.currentTime;

        notes.forEach((note) => {
            const oscillator = context.createOscillator();
            const gain = context.createGain();

            oscillator.type = "triangle";
            oscillator.frequency.value = midiToFrequency(note);

            // Shaping the tone with a quick attack and gradual release.
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.16, now + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

            oscillator.connect(gain);
            gain.connect(context.destination);

            oscillator.start(now);
            oscillator.stop(now + 1.15);
        });
    }

    function toggleNote(note) {
        if (answered) return;

        setSelectedNotes((current) =>
            current.includes(note)
                ? current.filter((selected) => selected !== note)
                : [...current, note]
        );

        playNotes([note]);
    }

    function checkAnswer() {
        if (sameNotes(selectedNotes, chord.notes)) {
            setScore((current) => current + 10);
            setStreak((current) => current + 1);
            setFeedback("That's it! You got the chord.");
        } else {
            setStreak(0);

            const missing = chord.notes.filter(
                (note) => !selectedNotes.includes(note)
            );
            const extra = selectedNotes.filter(
                (note) => !chord.notes.includes(note)
            );

            if (missing.length > 0 && extra.length > 0) {
                setFeedback("Close! Some notes are missing, and some don't belong.");
            } else if (missing.length > 0) {
                setFeedback("You're missing one or more notes.");
            } else {
                setFeedback("You selected an extra note. Try again.");
            }

            return;
        }

        setAnswered(true);
    }

    function nextChord() {
        setChord(createChord());
        setSelectedNotes([]);
        setAnswered(false);
        setFeedback("Select the notes that make up this chord.");
    }

    function clearSelection() {
        if (answered) return;

        setSelectedNotes([]);
        setFeedback("Selection cleared. Try again.");
    }

    return (
        <main className="music-page">
            <header className="music-header">
                <p className="music-eyebrow">OOPS! MUSIC THEORY</p>
                <h1>ChordNard 9,000,000</h1>
                <p>
                    I can't make you better at live performance but I can make you practice music theory.<br/>
                    Build the chord on the piano crafted for you.
                </p>
            </header>

            <section className="music-stats" aria-label="Game statistics">
                <div>
                    <span>Score</span>
                    <strong>{score}</strong>
                </div>
                <div>
                    <span>Streak</span>
                    <strong>{streak}</strong>
                </div>
            </section>

            <section className="music-card music-prompt">
                <p className="music-label">🎯 TARGET CHORD 🎹</p>
                <h2>{chord.name}</h2>
                <p>{chord.type}</p>

                <button
                    className="music-button music-button-secondary"
                    type="button"
                    onClick={() => playNotes(chord.notes)}
                >
                    Play chord
                </button>
            </section>

            <section className="music-card music-keyboard-section">
                <div className="music-section-heading">
                    <div>
                        <p className="music-label">🎼 YOUR PIANO 🎹</p>
                        <p className="music-hint">
                            Tap the keys to select or deselect notes
                        </p>
                    </div>
                    <span className="music-note-count">
                        {selectedNotes.length} selected
                    </span>
                </div>

                <PianoKeyboard
                    selectedNotes={selectedNotes}
                    onNoteToggle={toggleNote}
                    disabled={answered}
                />

                <div className="music-selected">
                    <span>Selected notes</span>
                    <strong>
                        {selectedNotes.length
                            ? [...selectedNotes]
                                  .sort((a, b) => a - b)
                                  .map(midiToName)
                                  .join(" · ")
                            : "None yet"}
                    </strong>
                </div>

                {!answered ? (
                    <div className="music-actions">
                        <button
                            className="music-button music-button-primary"
                            type="button"
                            onClick={checkAnswer}
                            disabled={selectedNotes.length === 0}
                        >
                            Submit answer
                        </button>
                        <button
                            className="music-button music-button-secondary"
                            type="button"
                            onClick={clearSelection}
                            disabled={selectedNotes.length === 0}
                        >
                            Clear
                        </button>
                    </div>
                ) : (
                    <div className="music-actions">
                        <button
                            className="music-button music-button-primary"
                            type="button"
                            onClick={nextChord}
                        >
                            Next chord
                        </button>
                        <button
                            className="music-button music-button-secondary"
                            type="button"
                            onClick={() => playNotes(chord.notes)}
                        >
                            Hear it again
                        </button>
                    </div>
                )}

                <p className="music-feedback" aria-live="polite">
                    {feedback}
                </p>
            </section>

            <footer className="music-footer">
                <img className="cat-piano" src="/christmas/music/cat_piano.gif" alt="cat piano"></img><img className="cat-piano" src="/christmas/music/cat_piano.gif" alt="cat piano"></img><img className="cat-piano" src="/christmas/music/cat_piano.gif" alt="cat piano"></img><img className="cat-piano" src="/christmas/music/cat_piano.gif" alt="cat piano"></img><img className="cat-piano" src="/christmas/music/cat_piano.gif" alt="cat piano"></img><img className="cat-piano" src="/christmas/music/cat_piano.gif" alt="cat piano"></img><img className="cat-piano" src="/christmas/music/cat_piano.gif" alt="cat piano"></img><img className="cat-piano" src="/christmas/music/cat_piano.gif" alt="cat piano"></img>
            </footer>
        </main>
    );
}