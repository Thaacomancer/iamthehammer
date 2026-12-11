const sounds = {
  sword: { wave: 'triangle', from: 520, to: 140, volume: 0.08, duration: 0.09, throttled: true },
  bow: { wave: 'sine', from: 750, to: 280, volume: 0.06, duration: 0.08, throttled: true },
  cannon: { wave: 'sawtooth', from: 110, to: 28, volume: 0.18, duration: 0.35 },
  horn: { wave: 'sawtooth', from: 146, to: 220, volume: 0.14, duration: 0.55, pitchTime: 0.4, ramp: 'linearRampToValueAtTime' },
  relic: { wave: 'triangle', from: 440, to: 660, volume: 0.15, duration: 0.4, pitchTime: 0.12, ramp: 'setValueAtTime' },
  tinto: { wave: 'sine', from: 300, to: 880, volume: 0.18, duration: 0.35, pitchTime: 0.25 },
  deploy: { wave: 'sine', from: 320, to: 480, volume: 0.08, duration: 0.07 },
};

let context;
let enabled = true;
let lastSound = 0;

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}

export function playSfx(type) {
  const sound = sounds[type];
  const now = performance.now();
  if (!enabled || (sound.throttled && now - lastSound < 65)) return;
  lastSound = now;
  try {
    context ??= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume();
    const start = context.currentTime;
    const end = start + sound.duration;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.type = sound.wave;
    oscillator.frequency.setValueAtTime(sound.from, start);
    const ramp = sound.ramp ?? 'exponentialRampToValueAtTime';
    oscillator.frequency[ramp](sound.to, start + (sound.pitchTime ?? sound.duration));
    gain.gain.setValueAtTime(sound.volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    oscillator.start(start);
    oscillator.stop(end);
  } catch {
    // Audio is optional when the browser has no available audio context.
  }
}
