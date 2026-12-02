import { MoodCategory } from '../types';

// Gentle Web Audio API chord preview engine so play buttons deliver real sound
class SongPreviewSynth {
  private ctx: AudioContext | null = null;
  private intervalId: number | null = null;
  private activeNodes: AudioNode[] = [];

  private getChordsForMood(mood: MoodCategory): number[][] {
    switch (mood) {
      case 'Hopeful':
        // Warm Fmaj7 -> G6 -> Em7 -> Am7
        return [
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 329.63],
          [164.81, 196.0, 246.94, 293.66],
          [220.0, 261.63, 329.63, 392.0],
        ];
      case 'Nostalgic':
        // Dreamy Cmaj7 -> Am9 -> Fmaj7 -> Gsus4
        return [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 493.88],
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 261.63, 293.66, 392.0],
        ];
      case 'Grateful':
        // Acoustic Dmaj7 -> Bm7 -> Gmaj7 -> A6
        return [
          [146.83, 220.0, 277.18, 369.99],
          [123.47, 185.0, 220.0, 293.66],
          [196.0, 246.94, 293.66, 369.99],
          [220.0, 277.18, 329.63, 369.99],
        ];
      case 'Celebration':
        // Uplifting Bbmaj7 -> C6 -> Dm9 -> Fmaj7
        return [
          [233.08, 293.66, 349.23, 440.0],
          [261.63, 329.63, 392.0, 440.0],
          [146.83, 220.0, 261.63, 329.63],
          [174.61, 220.0, 261.63, 329.63],
        ];
    }
  }

  private playChord(freqs: number[]) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.06, now + 0.35);
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);

    masterGain.connect(filter);
    filter.connect(this.ctx.destination);

    freqs.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      osc.connect(masterGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + 2.2);
      this.activeNodes.push(osc);
    });
  }

  start(mood: MoodCategory) {
    this.stop();
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      const chords = this.getChordsForMood(mood);
      let step = 0;
      this.playChord(chords[step % chords.length]);
      step += 1;

      this.intervalId = window.setInterval(() => {
        this.playChord(chords[step % chords.length]);
        step += 1;
      }, 2200);
    } catch {
      // Fail silently if browser blocks audio
    }
  }

  stop() {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Already stopped
      }
    });
    this.activeNodes = [];
  }
}

export const songPreviewSynth = new SongPreviewSynth();
