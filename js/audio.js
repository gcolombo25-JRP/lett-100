// ============================================================================
// 톡톡 100자문 — Web Audio API 자체 합성 효과음 엔진 (외부 음원 0개)
// 카톡 인앱 브라우저 및 iOS 사파리 첫 터치 자동 잠금 해제 포함
// ============================================================================

const SOUND_STORAGE_KEY = 'lett100_sound_v1';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.enabled = this._loadInitialEnabled();
    this.noiseBuffer = null;
  }

  _loadInitialEnabled() {
    try {
      const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
      if (saved === null) return true;
      return saved === 'true';
    } catch {
      return true;
    }
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(nextEnabled) {
    this.enabled = Boolean(nextEnabled);
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(this.enabled));
    } catch {
      // 사파리 개인정보 보호 모드 등 저장소 제한 시 무시
    }
    if (this.enabled) {
      this.unlock();
    }
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  _getNoiseBuffer(ctx) {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * 카카오톡 인앱 브라우저 및 모바일 사파리 정책 대응:
   * 첫 사용자 터치 시 suspend 해제 및 1샘플 무음 버퍼 재생으로 오디오 컨텍스트 잠금 해제
   */
  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      try {
        const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch {
        // 다음 터치에서 다시 시도
      }
    }
  }

  _readyContext() {
    if (!this.enabled) return null;
    const ctx = this._ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  /**
   * 방울이 '뽁!' 하고 터지는 맑은 물방울 효과음 + 5음계 가야금 여운
   */
  playPop(streakStep = 0) {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. 물방울 상승 사인파
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.085);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);

    // 2. 가벼운 탄성 클릭감 (대역 통과 노이즈)
    const noise = ctx.createBufferSource();
    noise.buffer = this._getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.Q.setValueAtTime(3.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.085, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.035);

    // 3. 연속 정답에 맞춰 올라가는 맑은 5음계 가야금 음색
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const safeIdx = Math.max(0, streakStep) % scale.length;
    const chimeOsc = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chimeOsc.type = 'triangle';
    chimeOsc.frequency.setValueAtTime(scale[safeIdx], now + 0.01);

    chimeGain.gain.setValueAtTime(0.001, now + 0.01);
    chimeGain.gain.linearRampToValueAtTime(0.11, now + 0.025);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    chimeOsc.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chimeOsc.start(now + 0.01);
    chimeOsc.stop(now + 0.26);
  }

  /**
   * 상단 빈칸에 붉은 도장이 '탁!' 찍히는 묵직하고 경쾌한 타격음
   */
  playStamp(slotIndex = 0) {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const isFourth = slotIndex === 3;

    // 1. 저음 목탁/인주 도장 울림 (4번째 도장은 더 묵직한 마무리 울림)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isFourth ? 165 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(isFourth ? 50 : 58, now + (isFourth ? 0.14 : 0.11));

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isFourth ? 0.36 : 0.32, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isFourth ? 0.17 : 0.13));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isFourth ? 0.18 : 0.14));

    // 2. 종이 위에 닿는 단단한 찰과음
    const noise = ctx.createBufferSource();
    noise.buffer = this._getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(880, now);
    filter.Q.setValueAtTime(1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.048);
  }

  /**
   * 오답 또는 순서가 다를 때 부담 없이 알리는 부드러운 저음 톤
   */
  playWrong() {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(255, now);
    osc.frequency.linearRampToValueAtTime(205, now + 0.16);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * 한 구절(4글자) 완성 시 맑은 5음계 화음
   */
  playPhraseComplete(hasSpeedBonus = false) {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = hasSpeedBonus
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51] // C5 E5 G5 C6 E6
      : [523.25, 659.25, 783.99, 1046.5];         // C5 E5 G5 C6

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /**
   * 등불 도움말이나 자동 힌트가 켜질 때 은은한 처마 풍경 소리
   */
  playHintChime() {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [
      { freq: 880.0, delay: 0, gainVal: 0.11 },     // A5
      { freq: 1318.51, delay: 0.06, gainVal: 0.08 }, // E6
    ].forEach((tone) => {
      const start = now + tone.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(tone.gainVal, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  /**
   * 4연속, 8연속, 12연속 달성 시 맑은 장식 화음
   */
  playStreakChime() {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [783.99, 1046.5].forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.32);
    });
  }

  /**
   * 빈 물결 영역을 가볍게 터치했을 때 잔잔한 물방울 소리
   */
  playWaterTap() {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /**
   * 5문제 1판 완료 시 따뜻한 전통 북 울림 + 축하 팡파레
   */
  playFanfare() {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. 포근한 시작 북 울림
    const drum = ctx.createOscillator();
    const drumGain = ctx.createGain();
    drum.type = 'sine';
    drum.frequency.setValueAtTime(112, now);
    drum.frequency.exponentialRampToValueAtTime(56, now + 0.22);

    drumGain.gain.setValueAtTime(0.001, now);
    drumGain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    drum.connect(drumGain);
    drumGain.connect(ctx.destination);
    drum.start(now);
    drum.stop(now + 0.28);

    const melody = [
      { freq: 392.0, offset: 0.05, dur: 0.22 },   // G4
      { freq: 523.25, offset: 0.16, dur: 0.22 },  // C5
      { freq: 587.33, offset: 0.27, dur: 0.22 },  // D5
      { freq: 659.25, offset: 0.38, dur: 0.26 },  // E5
      { freq: 783.99, offset: 0.51, dur: 0.32 },  // G5
      { freq: 1046.5, offset: 0.65, dur: 0.68 },  // C6
    ];

    melody.forEach((n) => {
      const start = now + n.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.17, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + n.dur + 0.02);
    });
  }

  /**
   * 화면 버튼 터치 시 가벼운 나무 클릭음
   */
  playClick() {
    const ctx = this._readyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const sound = new SoundEngine();
