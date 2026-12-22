import { usePreferencesStore } from "@/stores/preferences.store";

// Sound, voice and vibration, so a session can be followed with eyes closed. Tones are made with Web Audio
// (no files to load, so they work offline); speech uses the device's own voices.

let audio: AudioContext | null = null;

/**
 * Browsers (iOS Safari above all) only let a page make sound after a tap. Call this from the tap that starts a
 * session, so the cues that follow are heard.
 */
export function unlockAudio(): void {
	audio ??= new AudioContext();
	if (audio.state === "suspended") void audio.resume();
	// Speech on iOS also needs a first utterance inside a tap
	if ("speechSynthesis" in window) {
		const silent = new SpeechSynthesisUtterance("");
		silent.volume = 0;
		window.speechSynthesis.speak(silent);
	}
}

export type Tone = "breathe" | "hold" | "tick" | "done";

const TONES: Record<Tone, { freqs: number[]; length: number }> = {
	// Rising for breathing in, falling for holding, a short click for the countdown, a chord to finish
	breathe: { freqs: [523, 784], length: 0.18 },
	hold: { freqs: [784, 523], length: 0.18 },
	tick: { freqs: [880], length: 0.07 },
	done: { freqs: [523, 659, 784], length: 0.22 },
};

function beep(tone: Tone): void {
	if (!audio) return;
	const { freqs, length } = TONES[tone];
	const start = audio.currentTime;
	for (const [i, freq] of freqs.entries()) {
		const osc = audio.createOscillator();
		const gain = audio.createGain();
		const at = start + i * length;
		osc.type = "sine";
		osc.frequency.value = freq;
		gain.gain.setValueAtTime(0.0001, at);
		gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
		gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
		osc.connect(gain).connect(audio.destination);
		osc.start(at);
		osc.stop(at + length + 0.02);
	}
}

function speak(text: string): void {
	if (!("speechSynthesis" in window)) return;
	window.speechSynthesis.cancel();
	const utterance = new SpeechSynthesisUtterance(text);
	utterance.lang = "en-GB";
	utterance.rate = 1;
	window.speechSynthesis.speak(utterance);
}

const VIBRATIONS: Record<Tone, number[]> = {
	breathe: [200, 100, 200],
	hold: [500],
	tick: [40],
	done: [200, 100, 200, 100, 400],
};

/** Plays a cue as the preferences allow: a tone, a vibration, and words when there are some. */
export function cue(tone: Tone, words?: string): void {
	const { sound, voice, vibrate } = usePreferencesStore.getState();
	if (sound) beep(tone);
	if (vibrate && "vibrate" in navigator) navigator.vibrate(VIBRATIONS[tone]);
	if (voice && words) speak(words);
}

export function silence(): void {
	if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
