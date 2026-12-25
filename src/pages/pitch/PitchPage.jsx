import { useEffect, useRef, useState } from "react";
import {
    centsBetween,
    detectPitch,
    frequencyToMidi,
    midiToFrequency,
    midiToNoteName,
} from "../../utilities/pitchDetection.js";
import "./pitch.css";

const MIN_NOTE = 60; // C4
const MAX_NOTE = 71; // B4
const TUNING_TOLERANCE = 35;

function getRandomNote(previousNote) {
    let note;

    // Avoiding consecutive repetitions when selecting a new target.
    do {
        note = MIN_NOTE + Math.floor(
            Math.random() * (MAX_NOTE - MIN_NOTE + 1)
        );
    } while (note === previousNote);

    return note;
}

export default function PitchPage() {
    const [targetNote, setTargetNote] = useState(() =>
        getRandomNote(null)
    );
    const [frequency, setFrequency] = useState(null);
    const [listening, setListening] = useState(false);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [feedback, setFeedback] = useState("Sing or hum the note you hear.");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const audioContextRef = useRef(null);
    const streamRef = useRef(null);
    const analyserRef = useRef(null);
    const animationRef = useRef(null);
    const bufferRef = useRef(null);
    const lastUpdateRef = useRef(0);

    const targetFrequency = midiToFrequency(targetNote);
    const targetName = midiToNoteName(targetNote);
    const detectedNote = frequency
        ? midiToNoteName(frequencyToMidi(frequency))
        : "—";
    const cents = frequency
        ? centsBetween(frequency, targetFrequency)
        : null;

    // Releasing microphone and audio resources when leaving the page.
    useEffect(() => {
        return () => {
            cancelAnimationFrame(animationRef.current);

            streamRef.current?.getTracks().forEach((track) => {
                track.stop();
            });

            audioContextRef.current?.close();
        };
    }, []);

    // Playing the target note through the browser's audio output.
    async function playReference() {
        try {
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) {
                setError("Audio playback is not supported in this browser.");
                return;
            }

            if (!audioContextRef.current) {
                audioContextRef.current = new AudioContextClass();
            }

            const context = audioContextRef.current;
            await context.resume();

            const oscillator = context.createOscillator();
            const gain = context.createGain();

            oscillator.type = "sine";
            oscillator.frequency.value = targetFrequency;

            // Fading the note in and out to prevent abrupt audio clicks.
            gain.gain.setValueAtTime(0, context.currentTime);
            gain.gain.linearRampToValueAtTime(0.18, context.currentTime + 0.04);
            gain.gain.setValueAtTime(0.18, context.currentTime + 0.65);
            gain.gain.linearRampToValueAtTime(0, context.currentTime + 0.85);

            oscillator.connect(gain);
            gain.connect(context.destination);

            oscillator.start();
            oscillator.stop(context.currentTime + 0.9);
        } catch {
            setError("The reference note could not be played.");
        }
    }

    // Requesting microphone access and starting continuous pitch detection.
    async function startListening() {
        setError("");

        if (!navigator.mediaDevices?.getUserMedia) {
            setError("Microphone access requires a secure connection (HTTPS).");
            return;
        }

        try {
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) {
                setError("Audio input is not supported in this browser.");
                return;
            }

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: false,
                },
            });

            const context = audioContextRef.current || new AudioContextClass();
            audioContextRef.current = context;

            await context.resume();

            const analyser = context.createAnalyser();
            analyser.fftSize = 4096;
            analyser.smoothingTimeConstant = 0;

            const source = context.createMediaStreamSource(stream);
            source.connect(analyser);

            streamRef.current = stream;
            analyserRef.current = analyser;
            bufferRef.current = new Float32Array(analyser.fftSize);

            setListening(true);
            setMessage("Listening...");
            updatePitch();
        } catch (err) {
            if (err.name === "NotAllowedError") {
                setError("Microphone permission was denied. Allow access and try again.");
            } else if (err.name === "NotFoundError") {
                setError("No microphone was found.");
            } else {
                setError("Could not start the microphone. Please try again.");
            }
        }
    }

    // Sampling microphone audio and updating the detected pitch.
    function updatePitch(timestamp = 0) {
        const analyser = analyserRef.current;
        const buffer = bufferRef.current;
        const context = audioContextRef.current;

        if (!analyser || !buffer || !context) return;

        analyser.getFloatTimeDomainData(buffer);

        const detectedFrequency = detectPitch(buffer, context.sampleRate);

        // Limiting React updates while keeping pitch feedback responsive.
        if (timestamp - lastUpdateRef.current > 80) {
            setFrequency(detectedFrequency);
            lastUpdateRef.current = timestamp;
        }

        animationRef.current = requestAnimationFrame(updatePitch);
    }

    // Stopping microphone capture and clearing the current pitch reading.
    function stopListening() {
        cancelAnimationFrame(animationRef.current);

        streamRef.current?.getTracks().forEach((track) => {
            track.stop();
        });

        streamRef.current = null;
        analyserRef.current = null;
        bufferRef.current = null;

        setListening(false);
        setFrequency(null);
        setMessage("Microphone paused.");
    }

    // Checking whether the current voice pitch matches the target note.
    function checkPitch() {
        if (!frequency) {
            setMessage("I can't hear you. Try singing a little louder.");
            return;
        }

        if (Math.abs(cents) <= TUNING_TOLERANCE) {
            setScore((current) => current + 10);
            setStreak((current) => current + 1);
            setMessage("🎄🎁 IN TUNE 🦌🔔");
            setFeedback("You matched the note");

            setTargetNote((current) => getRandomNote(current));
            setFrequency(null);
        } else {
            setStreak(0);
            setMessage(
                cents < 0
                    ? "⛄ YOU'RE FLAT ⛄ (Try singing higher.)"
                    : "☃️ YOU'RE SHARP ☃️ (Try singing lower.)"
            );
        }
    }

    function skipNote() {
        setTargetNote((current) => getRandomNote(current));
        setFrequency(null);
        setStreak(0);
        setMessage("Try this note instead.");
        setFeedback("Sing or hum the note you hear.");
    }

    let pitchStatus = "Waiting to hear you sing...";

    if (frequency && cents !== null) {
        if (Math.abs(cents) <= TUNING_TOLERANCE) {
            pitchStatus = "In tune";
        } else if (cents < 0) {
            pitchStatus = "Too low";
        } else {
            pitchStatus = "Too high";
        }
    }

    return (
        <main className="pitch-page">
            <header className="pitch-header">
                <p className="pitch-eyebrow">GET YOUR PITCH UNDER CONTROL</p>
                <h1>The Super Christmas Singing Machine</h1>
                <p>
                    Listen to the note and sing/hum it back for feedback.
                </p>
            </header>

            <section className="pitch-stats" aria-label="Game statistics">
                <div>
                    <span>Score</span>
                    <strong>{score}</strong>
                </div>
                <div>
                    <span>Streak</span>
                    <strong>{streak}</strong>
                </div>
            </section>

            <section className="pitch-card">
                <p className="pitch-label">🎶 YOUR TARGET NOTE 🎵</p>
                <div className="pitch-target">{targetName}</div>
                <p className="pitch-frequency">
                    {targetFrequency.toFixed(1)} Hz
                </p>

                <button
                    className="pitch-button pitch-button-primary"
                    onClick={playReference}
                    type="button"
                >
                    Play reference note
                </button>

                <button
                    className="pitch-button pitch-button-secondary"
                    onClick={skipNote}
                    type="button"
                >
                    Skip note
                </button>
            </section>

            <section className="pitch-card pitch-listening-card">
                <p className="pitch-label">🗣️ YOUR VOICE 🗣️</p>
                <div className="pitch-detected">{detectedNote}</div>

                <p className="pitch-status">{pitchStatus}</p>

                <div className="pitch-meter" aria-label="Pitch accuracy">
                    <div className="pitch-meter-center" />
                    <div
                        className="pitch-meter-indicator"
                        style={{
                            left: `${Math.max(
                                2,
                                Math.min(98, 50 + (cents ?? 0) / 4)
                            )}%`,
                        }}
                    />
                </div>

                <div className="pitch-meter-labels">
                    <span>Flat</span>
                    <span>In tune</span>
                    <span>Sharp</span>
                </div>

                <p className="pitch-cents">
                    {cents === null
                        ? "—"
                        : `${Math.round(Math.abs(cents))} cents ${
                            cents < 0 ? "flat" : "sharp"
                        }`}
                </p>

                {!listening ? (
                    <button
                        className="pitch-button pitch-button-primary"
                        onClick={startListening}
                        type="button"
                    >
                        Enable microphone
                    </button>
                ) : (
                    <div className="pitch-actions">
                        <button
                            className="pitch-button pitch-button-primary"
                            onClick={checkPitch}
                            type="button"
                        >
                            Check my pitch
                        </button>
                        <button
                            className="pitch-button pitch-button-secondary"
                            onClick={stopListening}
                            type="button"
                        >
                            Stop listening
                        </button>
                    </div>
                )}

                <p className="pitch-message" aria-live="polite">
                    {message || feedback}
                </p>

                {error && (
                    <p className="pitch-error" role="alert">
                        {error}
                    </p>
                )}
            </section>

            <footer className="pitch-footer">
                Sing comfortably. There is no need to strain your voice.
            </footer>
        </main>
    );
}