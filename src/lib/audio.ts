// Web Audio APIを使ってメカニカルな合成音を鳴らすユーティリティ

// AudioContextはユーザーアクション後に初期化/再開する必要があるため遅延初期化
let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let soundEnabled = true;

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

// 通常のタイプ音（タイプライターのハンマーと歯車が噛み合う「ガチャン」という打鍵音）
export function playTypeSound(combo = 0): void {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // 1. 鋭い機械的クリック（高域バンドパスノイズ）
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400 + Math.min(combo, 30) * 35, now);
    filter.Q.setValueAtTime(1.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.02);

    // 2. 金属の打撃音（短いロー〜ミッドのサッド）
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'triangle';
    const baseFreq = 320 + Math.min(combo, 30) * 6;
    thudOsc.frequency.setValueAtTime(baseFreq, now);
    thudOsc.frequency.exponentialRampToValueAtTime(110, now + 0.035);

    thudGain.gain.setValueAtTime(0.14, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.04);

    // 3. 真鍮の倍音（オーバードライブ時は温かい金属共鳴を強調）
    const overtoneOsc = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    overtoneOsc.type = combo >= 20 ? 'sawtooth' : 'sine';
    const ringFreq = 980 + Math.min(combo, 40) * 18;
    overtoneOsc.frequency.setValueAtTime(ringFreq, now);
    overtoneOsc.frequency.exponentialRampToValueAtTime(ringFreq * 0.85, now + 0.045);

    overtoneGain.gain.setValueAtTime(combo >= 20 ? 0.055 : 0.03, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    overtoneOsc.connect(overtoneGain);
    overtoneGain.connect(ctx.destination);
    overtoneOsc.start(now);
    overtoneOsc.stop(now + 0.055);
  } catch (e) {
    console.error(e);
  }
}

// ミスした時の音（歯車ジャム・重い金属の引っかかり音）
export function playMissSound(): void {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // 不協和音の低音クランク
    const freqs = [105, 142];
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = freq === 105 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.13);

      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.135);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    // 金属の擦れ・ジャムノイズ
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.14, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.1);
  } catch (e) {
    console.error(e);
  }
}

// 単語入力完了時の音（高圧蒸気の「プシューッ」＋タイプライターのキャリッジリターンベル）
export function playFinishSound(): void {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // 1. 蒸気噴射音（バンドパスノイズのスイープ）
    const steamSrc = ctx.createBufferSource();
    steamSrc.buffer = getNoiseBuffer(ctx);
    const steamFilter = ctx.createBiquadFilter();
    steamFilter.type = 'bandpass';
    steamFilter.frequency.setValueAtTime(2200, now);
    steamFilter.frequency.exponentialRampToValueAtTime(550, now + 0.36);
    steamFilter.Q.setValueAtTime(0.9, now);

    const steamGain = ctx.createGain();
    steamGain.gain.setValueAtTime(0.01, now);
    steamGain.gain.linearRampToValueAtTime(0.18, now + 0.025);
    steamGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    steamSrc.connect(steamFilter);
    steamFilter.connect(steamGain);
    steamGain.connect(ctx.destination);
    steamSrc.start(now);
    steamSrc.stop(now + 0.38);

    // 2. 真鍮ベルの澄んだ和音
    const playBell = (freq: number, startTime: number, level: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(level, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.34);
    };

    playBell(1760, now, 0.09);
    playBell(2637, now + 0.02, 0.06);
  } catch (e) {
    console.error(e);
  }
}

// 物理ボタン・トグルスイッチの切り替え音
export function playSwitchSound(): void {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1600, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.14, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.014);

    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.016);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.025);

    oscGain.gain.setValueAtTime(0.09, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  } catch (e) {
    console.error(e);
  }
}
