// Finding the dominant frequency in a microphone audio buffer.
export function detectPitch(buffer, sampleRate) {
    const size = buffer.length;
    let rms = 0;

    for (let i = 0; i < size; i += 1) {
        rms += buffer[i] * buffer[i];
    }

    rms = Math.sqrt(rms / size);

    // Ignoring quiet audio to avoid detecting background noise.
    if (rms < 0.015) return null;

    const minLag = Math.floor(sampleRate / 1000);
    const maxLag = Math.floor(sampleRate / 65);
    let bestLag = -1;
    let bestCorrelation = 0;

    // Comparing the signal against delayed copies to find its repeating period.
    for (let lag = minLag; lag <= maxLag; lag += 1) {
        let correlation = 0;
        let leftEnergy = 0;
        let rightEnergy = 0;

        for (let i = 0; i < size - lag; i += 1) {
            const left = buffer[i];
            const right = buffer[i + lag];

            correlation += left * right;
            leftEnergy += left * left;
            rightEnergy += right * right;
        }

        const normalization = Math.sqrt(leftEnergy * rightEnergy);
        const normalizedCorrelation =
            normalization > 0 ? correlation / normalization : 0;

        if (normalizedCorrelation > bestCorrelation) {
            bestCorrelation = normalizedCorrelation;
            bestLag = lag;
        }
    }

    // Rejecting signals that do not have a sufficiently clear periodic pattern.
    if (bestLag === -1 || bestCorrelation < 0.82) return null;

    return sampleRate / bestLag;
}

// Converting a frequency into its nearest MIDI note number.
export function frequencyToMidi(frequency) {
    if (!frequency || frequency <= 0) return null;

    return Math.round(69 + 12 * Math.log2(frequency / 440));
}

// Naming a MIDI note using standard scientific pitch notation.
export function midiToNoteName(midi) {
    if (midi === null || midi === undefined) return "—";

    const noteNames = [
        "C", "C♯", "D", "D♯", "E", "F",
        "F♯", "G", "G♯", "A", "A♯", "B",
    ];

    const note = noteNames[((midi % 12) + 12) % 12];
    const octave = Math.floor(midi / 12) - 1;

    return `${note}${octave}`;
}

// Measuring the pitch difference between two frequencies in cents.
export function centsBetween(frequency, targetFrequency) {
    if (!frequency || !targetFrequency) return null;

    return 1200 * Math.log2(frequency / targetFrequency);
}

// Converting a MIDI note number into its corresponding frequency.
export function midiToFrequency(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
}