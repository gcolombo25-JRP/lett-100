// ============================================================================
// 톡톡 100자문 — 메인 게임 컨트롤러, 사용자 프로필, 접속·통계, 도감, 공유/종료
// ============================================================================

import {
  PACK_CATALOG,
  TOTAL_CHARS_COUNT,
  calculateBrainAge,
  generateRandomNickname,
  getDistractorsForPhrase,
  getPackMeta,
  getResultTitle,
  getStageInfo,
  loadPack,
  migrateLegacyProgress,
  shuffleArray,
  withRoJosa,
} from './data.js';
import { sound } from './audio.js';
import { BubbleStageEngine, ScreenFxEngine, computeBubbleLayoutParams } from './physics.js';
import {
  fetchCloudProgress,
  fetchVisitorStats,
  isSupabaseConfigured,
  logVisitToCloud,
  saveGameRecordToCloud,
  syncProgressToCloud,
} from './supabase.js';

const STORAGE_KEY = 'lett100_state_v1';
const SESSION_VISIT_KEY = 'lett100_visit_logged_v1';
const ROUND_SIZE = 5;
const SPEED_BONUS_LIMIT_MS = 10000;
const SPEED_BONUS_POINTS = 50;
const CHAR_POINTS = 25;

// DOM 참조
const screens = {
  start: document.getElementById('screen-start'),
  game: document.getElementById('screen-game'),
  result: document.getElementById('screen-result'),
  codex: document.getElementById('screen-codex'),
  share: document.getElementById('screen-share'),
  goodbye: document.getElementById('screen-goodbye'),
  stats: document.getElementById('screen-stats'),
};

const els = {
  selectPack: document.getElementById('select-pack'),
  startProgressLabel: document.getElementById('start-progress-label'),
  startProgressCount: document.getElementById('start-progress-count'),
  startProgressMax: document.getElementById('start-progress-max'),
  startProgressFill: document.getElementById('start-progress-fill'),
  startTodayBadge: document.getElementById('start-today-badge'),
  greetingHeadline: document.getElementById('greeting-headline'),
  greetingStatus: document.getElementById('greeting-status'),
  greetingStats: document.getElementById('greeting-stats'),
  btnEditNickname: document.getElementById('btn-edit-nickname'),
  btnModeEasy: document.getElementById('btn-mode-easy'),
  btnModeHard: document.getElementById('btn-mode-hard'),
  btnOpenCodex: document.getElementById('btn-open-codex'),
  btnSoundStart: document.getElementById('btn-sound-start'),
  btnOpenShare: document.getElementById('btn-open-share'),
  btnExitApp: document.getElementById('btn-exit-app'),

  btnGameHome: document.getElementById('btn-game-home'),
  btnSoundGame: document.getElementById('btn-sound-game'),
  btnFullscreenGame: document.getElementById('btn-fullscreen-game'),
  gameProgress: document.getElementById('game-progress'),
  gameScore: document.getElementById('game-score'),
  streakPill: document.getElementById('streak-pill'),
  btnLanternHint: document.getElementById('btn-lantern-hint'),
  lanternCount: document.getElementById('lantern-count'),
  meaningText: document.getElementById('meaning-text'),
  stampSlots: document.getElementById('stamp-slots'),
  guideBanner: document.getElementById('guide-banner'),
  bubbleStage: document.getElementById('bubble-stage'),
  bubbleLayer: document.getElementById('bubble-layer'),
  particleCanvas: document.getElementById('particle-canvas'),
  phraseClearOverlay: document.getElementById('phrase-clear-overlay'),
  clearWordText: document.getElementById('clear-word-text'),
  clearHanjaText: document.getElementById('clear-hanja-text'),
  clearSpeedSeal: document.getElementById('clear-speed-seal'),

  resultTitle: document.getElementById('result-title'),
  resultSubtitle: document.getElementById('result-subtitle'),
  resultBrainAge: document.getElementById('result-brain-age'),
  resultScore: document.getElementById('result-score'),
  resultTime: document.getElementById('result-time'),
  resultMistakes: document.getElementById('result-mistakes'),
  resultPhrases: document.getElementById('result-phrases'),
  resultCodexSummary: document.getElementById('result-codex-summary'),
  resultProgressFill: document.getElementById('result-progress-fill'),
  btnShare: document.getElementById('btn-share'),
  btnNextRound: document.getElementById('btn-next-round'),
  btnResultCodex: document.getElementById('btn-result-codex'),
  btnResultHome: document.getElementById('btn-result-home'),
  btnResultExit: document.getElementById('btn-result-exit'),

  codexCount: document.getElementById('codex-count'),
  codexTabs: document.getElementById('codex-tabs'),
  codexList: document.getElementById('codex-list'),
  btnCloseCodex: document.getElementById('btn-close-codex'),
  btnClearCodex: document.getElementById('btn-clear-codex'),

  btnCloseShare: document.getElementById('btn-close-share'),
  sharePreviewText: document.getElementById('share-preview-text'),
  btnShareProgramNative: document.getElementById('btn-share-program-native'),
  btnShareProgramCopy: document.getElementById('btn-share-program-copy'),

  goodbyeSummaryText: document.getElementById('goodbye-summary-text'),
  goodbyeNoteText: document.getElementById('goodbye-note-text'),
  btnCloseWindow: document.getElementById('btn-close-window'),
  btnReopenApp: document.getElementById('btn-reopen-app'),

  statsDateBadge: document.getElementById('stats-date-badge'),
  statsStatusMsg: document.getElementById('stats-status-msg'),
  statsSummaryGrid: document.getElementById('stats-summary-grid'),
  statTodayUnique: document.getElementById('stat-today-unique'),
  statTodayNew: document.getElementById('stat-today-new'),
  statTodayGames: document.getElementById('stat-today-games'),
  statTotalPlayers: document.getElementById('stat-total-players'),
  statsActiveList: document.getElementById('stats-active-list'),
  statsRecentList: document.getElementById('stats-recent-list'),
  btnRefreshStats: document.getElementById('btn-refresh-stats'),
  btnCloseStats: document.getElementById('btn-close-stats'),

  modalWelcome: document.getElementById('modal-welcome'),
  welcomeNicknameDisplay: document.getElementById('welcome-nickname-display'),
  btnWelcomeRename: document.getElementById('btn-welcome-rename'),
  btnWelcomeStart: document.getElementById('btn-welcome-start'),

  modalNickname: document.getElementById('modal-nickname'),
  inputNickname: document.getElementById('input-nickname'),
  nicknameError: document.getElementById('nickname-error'),
  btnRandomNickname: document.getElementById('btn-random-nickname'),
  btnCancelNickname: document.getElementById('btn-cancel-nickname'),
  btnSaveNickname: document.getElementById('btn-save-nickname'),

  fxCanvas: document.getElementById('fx-canvas'),
  toast: document.getElementById('toast'),
};

// 영구 저장 상태
let codexState = loadCodexState();

// 현재 게임 진행 상태
let currentScreen = 'start';
let previousScreenBeforeCodex = 'start';
let previousScreenBeforeShare = 'start';
let activeCodexPackId = 'cheoja-1';
let guideTimerId = null;
let transitionTimerId = null;
let toastTimerId = null;
let clearCodexArmTimerId = null;
let scoreBumpTimerId = null;
let scoreCountRafId = null;
let lastShareSummary = null;

const session = {
  mode: 'easy',
  phrases: [],
  phraseIndex: 0,
  slotIndex: 0,
  score: 0,
  streak: 0,
  lanternsLeft: 3,
  isDoublePhrase: false,
  phraseGen: 0,
  roundMistakes: 0,
  phraseMistakes: 0,
  charWrongStreak: 0,
  roundStartTime: 0,
  phraseStartTime: 0,
  unlockedBeforeRound: 0,
  isAdvancing: false,
};

const physics = new BubbleStageEngine({
  stageEl: els.bubbleStage,
  layerEl: els.bubbleLayer,
  canvasEl: els.particleCanvas,
});

const screenFx = new ScreenFxEngine({
  canvasEl: els.fxCanvas,
  containerEl: document.getElementById('app'),
});

// ============================================================================
// 저장소 관리
// ============================================================================

function getTodayDateKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadCodexState() {
  const today = getTodayDateKey();
  const fallback = {
    nickname: generateRandomNickname(),
    hasSeenWelcome: false,
    firstVisitDate: '',
    lastVisitDate: '',
    visitDays: 0,
    visitCount: 0,
    unlockedSlots: [],
    completedPhrases: [],
    selectedPackId: 'cheoja-1',
    schemaVersion: 2,
    todayDate: today,
    todayRounds: 0,
    totalGames: 0,
    totalPlaySec: 0,
    totalCorrect: 0,
    totalMistakes: 0,
    totalScore: 0,
    bestScore: 0,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const sameDay = parsed.todayDate === today;
    const rawNickname = typeof parsed.nickname === 'string' ? parsed.nickname.trim() : '';
    const rawUnlocked = Array.isArray(parsed.unlockedSlots) ? parsed.unlockedSlots : [];
    const rawCompleted = Array.isArray(parsed.completedPhrases) ? parsed.completedPhrases : [];
    const schemaVer = Number.isFinite(parsed.schemaVersion) ? parsed.schemaVersion : 1;
    const migrated = migrateLegacyProgress(rawUnlocked, rawCompleted, schemaVer);
    const packId = typeof parsed.selectedPackId === 'string' && PACK_CATALOG.some((p) => p.id === parsed.selectedPackId)
      ? parsed.selectedPackId
      : 'cheoja-1';

    return {
      nickname: rawNickname.length >= 2 ? rawNickname.slice(0, 12) : generateRandomNickname(),
      hasSeenWelcome: Boolean(parsed.hasSeenWelcome),
      firstVisitDate: typeof parsed.firstVisitDate === 'string' ? parsed.firstVisitDate : '',
      lastVisitDate: typeof parsed.lastVisitDate === 'string' ? parsed.lastVisitDate : '',
      visitDays: Number.isFinite(parsed.visitDays) ? parsed.visitDays : 0,
      visitCount: Number.isFinite(parsed.visitCount) ? parsed.visitCount : 0,
      unlockedSlots: migrated.unlockedSlots,
      completedPhrases: migrated.completedPhrases,
      selectedPackId: packId,
      schemaVersion: 2,
      todayDate: today,
      todayRounds: sameDay && Number.isFinite(parsed.todayRounds) ? parsed.todayRounds : 0,
      totalGames: Number.isFinite(parsed.totalGames) ? parsed.totalGames : 0,
      totalPlaySec: Number.isFinite(parsed.totalPlaySec) ? parsed.totalPlaySec : 0,
      totalCorrect: Number.isFinite(parsed.totalCorrect) ? parsed.totalCorrect : 0,
      totalMistakes: Number.isFinite(parsed.totalMistakes) ? parsed.totalMistakes : 0,
      totalScore: Number.isFinite(parsed.totalScore) ? parsed.totalScore : 0,
      bestScore: Number.isFinite(parsed.bestScore) ? parsed.bestScore : 0,
    };
  } catch {
    return fallback;
  }
}

function recordSessionVisit() {
  const today = getTodayDateKey();
  let alreadyLogged = false;
  try {
    alreadyLogged = window.sessionStorage.getItem(SESSION_VISIT_KEY) === '1';
  } catch {
    alreadyLogged = false;
  }

  const isBrandNewUser = !codexState.firstVisitDate;
  if (isBrandNewUser) {
    codexState.firstVisitDate = today;
    codexState.lastVisitDate = today;
    codexState.visitDays = 1;
    codexState.visitCount = 1;
  } else if (!alreadyLogged) {
    codexState.visitCount = Math.max(1, codexState.visitCount || 0) + 1;
    if (codexState.lastVisitDate !== today) {
      codexState.visitDays = Math.max(1, codexState.visitDays || 1) + 1;
      codexState.lastVisitDate = today;
    }
  }

  if (!alreadyLogged) {
    saveCodexState();
    try {
      window.sessionStorage.setItem(SESSION_VISIT_KEY, '1');
    } catch {
      // sessionStorage 제한 시 무시
    }
    const unlockedCount = getUnlockedCount();
    const stage = getStageInfo(unlockedCount);
    void logVisitToCloud({
      nickname: codexState.nickname,
      visitDay: codexState.visitDays,
      stageLevel: stage.level,
      unlockedCount,
      isFirstVisit: isBrandNewUser,
    });
    void syncProgressToCloud(codexState, stage.level);
  }

  return !codexState.hasSeenWelcome && codexState.visitCount <= 1;
}

function incrementTodayRounds() {
  const today = getTodayDateKey();
  if (codexState.todayDate !== today) {
    codexState.todayDate = today;
    codexState.todayRounds = 0;
  }
  codexState.todayRounds += 1;
  saveCodexState();
}

function saveCodexState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(codexState));
  } catch {
    // 저장소 제한 환경에서도 게임은 정상 진행
  }
}

function unlockCharacterSlot(phraseId, slotIndex) {
  const key = `${phraseId}:${slotIndex}`;
  if (!codexState.unlockedSlots.includes(key)) {
    codexState.unlockedSlots.push(key);
    saveCodexState();
  }
}

function markPhraseCompleted(phraseId) {
  if (!codexState.completedPhrases.includes(phraseId)) {
    codexState.completedPhrases.push(phraseId);
    saveCodexState();
  }
}

function getUnlockedCount() {
  return codexState.unlockedSlots.length;
}

// ============================================================================
// 화면 전환 및 UI 동기화
// ============================================================================

function showScreen(name) {
  currentScreen = name;
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('is-active', key === name);
  });

  if (name !== 'game') {
    physics.clear();
    clearTimers();
  }
  if (name !== 'game' && name !== 'result') {
    screenFx.clear();
  }
}

function clearTimers() {
  if (guideTimerId) {
    window.clearTimeout(guideTimerId);
    guideTimerId = null;
  }
  if (transitionTimerId) {
    window.clearTimeout(transitionTimerId);
    transitionTimerId = null;
  }
  if (scoreCountRafId !== null) {
    window.cancelAnimationFrame(scoreCountRafId);
    scoreCountRafId = null;
  }
}

function syncSoundButtons() {
  const enabled = sound.isEnabled();
  const buttons = document.querySelectorAll('.btn-sound');
  buttons.forEach((btn) => {
    btn.classList.toggle('is-muted', !enabled);
    btn.setAttribute('aria-pressed', String(enabled));
    const labelEl = btn.querySelector('.sound-label');
    if (labelEl) {
      labelEl.textContent = enabled ? '소리 켜짐' : '소리 꺼짐';
    }
  });
}

function getPackUnlockedCount(packMeta) {
  const minId = packMeta.startId;
  const maxId = packMeta.startId + packMeta.count - 1;
  let count = 0;
  for (const key of codexState.unlockedSlots) {
    const pid = Number(String(key).split(':')[0]);
    if (pid >= minId && pid <= maxId) count += 1;
  }
  return count;
}

function initPackSelector() {
  if (!els.selectPack) return;
  els.selectPack.innerHTML = '';
  for (const meta of PACK_CATALOG) {
    const opt = document.createElement('option');
    opt.value = meta.id;
    opt.textContent = `${meta.title} (${meta.count * 4}자)`;
    els.selectPack.appendChild(opt);
  }
  els.selectPack.value = codexState.selectedPackId || 'cheoja-1';
}

function refreshStartProgress() {
  const count = getUnlockedCount();
  const stage = getStageInfo(count);
  const packMeta = getPackMeta(codexState.selectedPackId);
  const packMax = packMeta.count * 4;
  const packUnlocked = getPackUnlockedCount(packMeta);

  if (els.selectPack) {
    els.selectPack.value = packMeta.id;
  }
  if (els.startProgressLabel) {
    els.startProgressLabel.textContent = `${packMeta.title} (전체 ${count.toLocaleString('ko-KR')}/${TOTAL_CHARS_COUNT.toLocaleString('ko-KR')}자)`;
  }
  els.startProgressCount.textContent = String(packUnlocked);
  if (els.startProgressMax) {
    els.startProgressMax.textContent = String(packMax);
  }
  const pct = packMax > 0 ? Math.min(100, Math.round((packUnlocked / packMax) * 100)) : 0;
  els.startProgressFill.style.width = `${pct}%`;

  const visitDays = Math.max(1, codexState.visitDays || 1);
  const visitCount = Math.max(1, codexState.visitCount || 1);
  const isReturning = visitCount > 1 || visitDays > 1;

  els.greetingHeadline.textContent = isReturning
    ? `다시 오셨네요, ${codexState.nickname}님!`
    : `반갑습니다, ${codexState.nickname}님!`;

  els.greetingStatus.textContent = isReturning
    ? `출석 ${visitDays}일차 · 현재 ${stage.label} (${stage.title})`
    : `첫 방문 · 현재 ${stage.label} (${stage.title})`;

  const totalScoreText = (codexState.totalScore || 0).toLocaleString('ko-KR');
  const bestScoreText = (codexState.bestScore || 0).toLocaleString('ko-KR');
  els.greetingStats.textContent = `접속 ${visitCount}회 · 완주 ${codexState.totalGames || 0}판 · 누적 ${totalScoreText}점 · 최고 ${bestScoreText}점`;

  const today = getTodayDateKey();
  const rounds = codexState.todayDate === today ? codexState.todayRounds : 0;
  if (rounds > 0) {
    els.startTodayBadge.textContent = `오늘 ${rounds}판 완주 · 두뇌 운동 중`;
    els.startTodayBadge.hidden = false;
  } else {
    els.startTodayBadge.hidden = true;
  }
}

function showToast(message, durationMs = 2000) {
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  if (toastTimerId) {
    window.clearTimeout(toastTimerId);
  }
  toastTimerId = window.setTimeout(() => {
    els.toast.classList.remove('is-visible');
  }, durationMs);
}

function showGuide(message, isHint = false) {
  els.guideBanner.textContent = message;
  els.guideBanner.classList.toggle('is-hint', isHint);
  els.guideBanner.classList.add('is-visible');

  if (guideTimerId) {
    window.clearTimeout(guideTimerId);
  }
  guideTimerId = window.setTimeout(() => {
    els.guideBanner.classList.remove('is-visible');
  }, 1500);
}

function hideGuideImmediately() {
  if (guideTimerId) {
    window.clearTimeout(guideTimerId);
    guideTimerId = null;
  }
  els.guideBanner.classList.remove('is-visible', 'is-hint');
  els.guideBanner.textContent = '';
}

function formatDurationKorean(totalSec) {
  const sec = Math.max(1, Math.round(totalSec));
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  if (min <= 0) return `${rem}초`;
  if (rem === 0) return `${min}분`;
  return `${min}분 ${rem}초`;
}

// ============================================================================
// 게임 진행 로직
// ============================================================================

function selectRoundPhrases(packPhrases) {
  const completedSet = new Set(codexState.completedPhrases);
  const remaining = packPhrases.filter((p) => !completedSet.has(p.id));

  if (remaining.length >= ROUND_SIZE) {
    return remaining.slice(0, ROUND_SIZE);
  }

  if (remaining.length > 0) {
    const fillerPool = shuffleArray(packPhrases.filter((p) => completedSet.has(p.id)));
    return [...remaining, ...fillerPool.slice(0, ROUND_SIZE - remaining.length)];
  }

  return shuffleArray(packPhrases).slice(0, ROUND_SIZE);
}

function isFullscreenSupported() {
  const root = document.documentElement;
  const enabled = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const hasRequest = Boolean(root && (root.requestFullscreen || root.webkitRequestFullscreen));
  return Boolean(enabled && hasRequest);
}

function isFullscreenActive() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function syncFullscreenButton() {
  if (!els.btnFullscreenGame) return;
  if (!isFullscreenSupported()) {
    els.btnFullscreenGame.hidden = true;
    return;
  }
  els.btnFullscreenGame.hidden = false;
  const active = isFullscreenActive();
  els.btnFullscreenGame.classList.toggle('is-fullscreen', active);
  els.btnFullscreenGame.setAttribute('aria-pressed', String(active));
}

function enterFullscreen() {
  try {
    window.scrollTo(0, 1);
  } catch {
    // 무시
  }
  if (!isFullscreenSupported() || isFullscreenActive()) return;
  const root = document.documentElement;
  try {
    const req = root.requestFullscreen
      ? root.requestFullscreen({ navigationUI: 'hide' })
      : root.webkitRequestFullscreen();
    if (req && typeof req.catch === 'function') {
      req.catch(() => {});
    }
  } catch {
    // 인앱 브라우저/정책 제한 시 조용히 무시
  }
}

function exitFullscreen() {
  if (!isFullscreenActive()) return;
  try {
    const exit = document.exitFullscreen
      ? document.exitFullscreen()
      : document.webkitExitFullscreen
        ? document.webkitExitFullscreen()
        : null;
    if (exit && typeof exit.catch === 'function') {
      exit.catch(() => {});
    }
  } catch {
    // 무시
  }
}

function toggleFullscreen() {
  sound.playClick();
  if (isFullscreenActive()) {
    exitFullscreen();
  } else {
    enterFullscreen();
  }
}

async function startRound(mode) {
  sound.unlock();
  sound.playClick();
  enterFullscreen();

  const packPhrases = await loadPack(codexState.selectedPackId);

  session.mode = mode;
  session.phrases = selectRoundPhrases(packPhrases);
  session.phraseIndex = 0;
  session.slotIndex = 0;
  session.score = 0;
  session.streak = 0;
  session.lanternsLeft = 3;
  session.isDoublePhrase = false;
  session.roundMistakes = 0;
  session.phraseMistakes = 0;
  session.charWrongStreak = 0;
  session.roundStartTime = performance.now();
  session.phraseStartTime = session.roundStartTime;
  session.unlockedBeforeRound = getUnlockedCount();
  session.isAdvancing = false;

  showScreen('game');
  loadCurrentPhrase();
}

function updateStreakPill() {
  const s = session.streak;
  if (s < 2) {
    els.streakPill.hidden = true;
    els.streakPill.textContent = '';
    return;
  }
  let label = `${s}연속 정답`;
  if (s >= 12) {
    label = `${s}연속 · 신의 손끝`;
  } else if (s >= 8) {
    label = `${s}연속 · 일필휘지`;
  } else if (s >= 4) {
    label = `${s}연속 · 척척박사`;
  }
  els.streakPill.textContent = label;
  els.streakPill.hidden = false;
}

function updateLanternButton() {
  els.lanternCount.textContent = `등불 ${session.lanternsLeft}`;
  els.btnLanternHint.disabled = session.lanternsLeft <= 0;
}

function bumpScoreDisplay() {
  els.gameScore.textContent = `${session.score}점`;
  els.gameScore.classList.remove('is-bump');
  void els.gameScore.offsetWidth;
  els.gameScore.classList.add('is-bump');
  if (scoreBumpTimerId) {
    window.clearTimeout(scoreBumpTimerId);
  }
  scoreBumpTimerId = window.setTimeout(() => {
    els.gameScore.classList.remove('is-bump');
  }, 200);
}

function getSlotCenterClient(idx) {
  const slots = els.stampSlots.querySelectorAll('.stamp-slot');
  const slotEl = slots[idx];
  if (!slotEl) return null;
  const rect = slotEl.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function loadCurrentPhrase() {
  clearTimers();
  hideGuideImmediately();
  screenFx.clear();
  els.phraseClearOverlay.classList.remove('is-visible');
  els.clearSpeedSeal.hidden = true;

  const phrase = session.phrases[session.phraseIndex];
  session.phraseGen += 1;
  session.slotIndex = 0;
  session.phraseMistakes = 0;
  session.charWrongStreak = 0;
  session.phraseStartTime = performance.now();
  session.isAdvancing = false;
  session.isDoublePhrase = session.phraseIndex === session.phrases.length - 1;

  els.gameScore.textContent = `${session.score}점`;

  if (session.isDoublePhrase) {
    els.gameProgress.textContent = `${session.phraseIndex + 1}/${ROUND_SIZE} · 점수 2배`;
    els.gameProgress.classList.add('topbar-progress--double');
  } else {
    const shortCat = phrase.category === '천자문 명구' ? '천자문' : '사자성어';
    els.gameProgress.textContent = `${session.phraseIndex + 1}/${ROUND_SIZE} · ${shortCat}`;
    els.gameProgress.classList.remove('topbar-progress--double');
  }

  updateStreakPill();
  updateLanternButton();
  els.meaningText.textContent = phrase.meaning;

  resetStampSlots();

  // 화면 레이아웃이 완전히 측정된 뒤 방울 10~12개 생성
  window.requestAnimationFrame(() => {
    if (currentScreen !== 'game') return;
    physics.measure();
    const { count } = computeBubbleLayoutParams(physics.width, physics.height);
    const distractorCount = Math.max(6, Math.min(8, count - 4));
    const distractors = getDistractorsForPhrase(phrase, distractorCount);

    const bubbleItems = shuffleArray([
      ...phrase.chars.map((c) => ({ hanja: c.hanja, eum: c.eum, isTarget: true })),
      ...distractors.map((d) => ({ hanja: d.hanja, eum: d.eum, isTarget: false })),
    ]);

    physics.spawnBubbles(bubbleItems, session.mode);
  });
}

function resetStampSlots() {
  els.stampSlots.classList.remove('is-complete');
  const slots = els.stampSlots.querySelectorAll('.stamp-slot');
  slots.forEach((slotEl, idx) => {
    slotEl.className = idx === 0 ? 'stamp-slot is-active' : 'stamp-slot';
    slotEl.innerHTML = '<span class="slot-placeholder">?</span>';
  });
}

function stampSlotAt(idx, charObj) {
  const slots = els.stampSlots.querySelectorAll('.stamp-slot');
  const slotEl = slots[idx];
  if (!slotEl) return;

  slotEl.classList.remove('is-active');
  slotEl.classList.add('is-stamped');
  slotEl.innerHTML = `<span class="stamp-hanja">${charObj.hanja}</span><span class="stamp-eum">${charObj.eum}</span>`;

  if (idx + 1 < slots.length) {
    slots[idx + 1].classList.add('is-active');
  }
}

function handleBubbleTap(bubble) {
  if (!bubble || !bubble.active || session.isAdvancing) return;

  const phrase = session.phrases[session.phraseIndex];
  const expected = phrase.chars[session.slotIndex];
  if (!expected) return;

  // 다다익선(多多益善) 등 중복 글자 안전 처리를 위해 인덱스 대신 한자 값으로 비교
  if (bubble.hanja === expected.hanja) {
    handleCorrectTap(bubble, phrase, expected);
  } else {
    handleWrongTap(bubble, phrase, expected);
  }
}

function handleCorrectTap(bubble, phrase, expected) {
  const targetSlotIdx = session.slotIndex;
  const gen = session.phraseGen;
  const bubbleCenter = physics.getBubbleCenterClient(bubble);
  const slotCenter = getSlotCenterClient(targetSlotIdx);

  session.streak += 1;
  const basePts = session.isDoublePhrase ? CHAR_POINTS * 2 : CHAR_POINTS;
  const streakBonus =
    session.streak >= 12 ? 15 : session.streak >= 8 ? 10 : session.streak >= 4 ? 5 : 0;
  const earnedPts = basePts + streakBonus;
  const isGoldFx = session.isDoublePhrase || session.streak >= 4;

  physics.popBubble(bubble, { scoreText: `+${earnedPts}`, isGold: isGoldFx });
  physics.setHintHanja(null);
  sound.playPop(session.streak - 1);

  if (session.streak === 4 || session.streak === 8 || session.streak === 12) {
    window.setTimeout(() => {
      if (currentScreen === 'game') {
        sound.playStreakChime();
      }
    }, 110);
  }

  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(25);
    } catch {
      // 미지원 브라우저 무시
    }
  }

  unlockCharacterSlot(phrase.id, targetSlotIdx);

  session.score += earnedPts;
  bumpScoreDisplay();
  updateStreakPill();
  session.charWrongStreak = 0;
  session.slotIndex += 1;

  const isPhraseDone = session.slotIndex >= phrase.chars.length;
  if (isPhraseDone) {
    session.isAdvancing = true;
  }

  const finalizeStamp = () => {
    if (currentScreen !== 'game' || session.phraseGen !== gen) return;
    stampSlotAt(targetSlotIdx, expected);
    sound.playStamp(targetSlotIdx);

    if (isPhraseDone) {
      els.stampSlots.classList.add('is-complete');
      transitionTimerId = window.setTimeout(() => {
        if (currentScreen !== 'game' || session.phraseGen !== gen) return;
        completeCurrentPhrase(phrase);
      }, 170);
    }
  };

  if (bubbleCenter && slotCenter) {
    screenFx.launchSealOrb({
      fromX: bubbleCenter.x,
      fromY: bubbleCenter.y,
      toX: slotCenter.x,
      toY: slotCenter.y,
      isGold: isGoldFx,
      onArrive: finalizeStamp,
    });
  } else {
    finalizeStamp();
  }
}

function handleWrongTap(bubble, phrase, expected) {
  session.roundMistakes += 1;
  session.phraseMistakes += 1;
  session.charWrongStreak += 1;
  session.streak = 0;
  updateStreakPill();

  physics.shakeBubble(bubble);
  sound.playWrong();

  // 아직 남은 정답 글자 중 뒷순서 글자를 눌렀는지 확인
  const remainingFutureChars = phrase.chars.slice(session.slotIndex + 1);
  const isOutOfOrder = remainingFutureChars.some((c) => c.hanja === bubble.hanja);

  if (isOutOfOrder && session.charWrongStreak === 1) {
    showGuide('앞 글자부터 순서대로 눌러보세요', false);
  } else if (session.slotIndex === 0) {
    showGuide(`힌트: 다음 글자는 '${expected.eum}'${withRoJosa(expected.eum)} 시작합니다`, true);
  } else {
    showGuide(`힌트: 다음 글자는 '${expected.eum}'입니다`, true);
  }

  // 같은 자리에서 연속 2회 이상 실수 시 정답 방울에 황금빛 힌트 광채 표시
  if (session.charWrongStreak >= 2) {
    physics.setHintHanja(expected.hanja);
    sound.playHintChime();
  }
}

function handleLanternHint() {
  if (currentScreen !== 'game' || session.isAdvancing || session.lanternsLeft <= 0) return;
  const phrase = session.phrases[session.phraseIndex];
  const expected = phrase && phrase.chars[session.slotIndex];
  if (!expected) return;

  sound.unlock();
  session.lanternsLeft -= 1;
  updateLanternButton();
  physics.setHintHanja(expected.hanja);
  sound.playHintChime();
  showGuide('등불로 다음 글자를 밝혀드렸어요', true);
}

function completeCurrentPhrase(phrase) {
  session.isAdvancing = true;
  hideGuideImmediately();
  markPhraseCompleted(phrase.id);

  const phraseElapsedMs = performance.now() - session.phraseStartTime;
  const earnedSpeedBonus = phraseElapsedMs <= SPEED_BONUS_LIMIT_MS && session.phraseMistakes === 0;

  if (earnedSpeedBonus) {
    const bonusPts = session.isDoublePhrase ? SPEED_BONUS_POINTS * 2 : SPEED_BONUS_POINTS;
    session.score += bonusPts;
    els.clearSpeedSeal.textContent = `신속 급제 +${bonusPts}점`;
    bumpScoreDisplay();
  }

  physics.spawnCelebrationParticles(session.isDoublePhrase);
  sound.playPhraseComplete(earnedSpeedBonus);

  els.clearWordText.textContent = phrase.word;
  els.clearHanjaText.textContent = phrase.hanja;
  els.clearSpeedSeal.hidden = !earnedSpeedBonus;
  els.phraseClearOverlay.classList.add('is-visible');

  transitionTimerId = window.setTimeout(() => {
    if (currentScreen !== 'game') return;
    session.phraseIndex += 1;
    if (session.phraseIndex < session.phrases.length) {
      loadCurrentPhrase();
    } else {
      finishRound();
    }
  }, 1300);
}

// ============================================================================
// 결과 화면 & 카톡 공유
// ============================================================================

function animateScoreCountUp(targetScore) {
  if (scoreCountRafId !== null) {
    window.cancelAnimationFrame(scoreCountRafId);
    scoreCountRafId = null;
  }
  const start = performance.now();
  const dur = 650;
  const tick = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    els.resultScore.textContent = `${Math.round(targetScore * eased)}점`;
    if (t < 1 && currentScreen === 'result') {
      scoreCountRafId = window.requestAnimationFrame(tick);
    } else {
      els.resultScore.textContent = `${targetScore}점`;
      scoreCountRafId = null;
    }
  };
  scoreCountRafId = window.requestAnimationFrame(tick);
}

function finishRound() {
  incrementTodayRounds();
  const totalElapsedSec = Math.max(1, Math.round((performance.now() - session.roundStartTime) / 1000));
  const { title, subtitle } = getResultTitle({
    score: session.score,
    elapsedSec: totalElapsedSec,
    mistakes: session.roundMistakes,
    mode: session.mode,
  });
  const brainAge = calculateBrainAge({
    elapsedSec: totalElapsedSec,
    mistakes: session.roundMistakes,
    mode: session.mode,
  });

  const totalUnlocked = getUnlockedCount();
  const newlyUnlocked = Math.max(0, totalUnlocked - session.unlockedBeforeRound);
  const stage = getStageInfo(totalUnlocked);

  codexState.totalGames = (codexState.totalGames || 0) + 1;
  codexState.totalPlaySec = (codexState.totalPlaySec || 0) + totalElapsedSec;
  codexState.totalCorrect = (codexState.totalCorrect || 0) + ROUND_SIZE * 4;
  codexState.totalMistakes = (codexState.totalMistakes || 0) + session.roundMistakes;
  codexState.totalScore = (codexState.totalScore || 0) + session.score;
  codexState.bestScore = Math.max(codexState.bestScore || 0, session.score);
  saveCodexState();

  void saveGameRecordToCloud({
    nickname: codexState.nickname,
    stageLevel: stage.level,
    mode: session.mode,
    score: session.score,
    elapsedSec: totalElapsedSec,
    mistakes: session.roundMistakes,
    brainAge,
    title,
    unlockedCount: totalUnlocked,
  });
  void syncProgressToCloud(codexState, stage.level);

  lastShareSummary = {
    title,
    brainAge,
    totalUnlocked,
  };

  els.resultTitle.textContent = title;
  els.resultTitle.classList.remove('is-slamming');
  void els.resultTitle.offsetWidth;
  els.resultTitle.classList.add('is-slamming');

  els.resultSubtitle.textContent = subtitle;
  els.resultBrainAge.textContent = `${brainAge}세`;
  els.resultScore.textContent = '0점';
  els.resultTime.textContent = formatDurationKorean(totalElapsedSec);
  els.resultMistakes.textContent = `${session.roundMistakes}회`;

  els.resultPhrases.innerHTML = '';
  for (const p of session.phrases) {
    const li = document.createElement('li');
    li.className = 'result-phrase-item';
    li.innerHTML = `<span class="result-phrase-word">${p.word}</span><span class="result-phrase-hanja">${p.hanja}</span>`;
    els.resultPhrases.appendChild(li);
  }

  if (newlyUnlocked > 0) {
    els.resultCodexSummary.textContent = `이번 판으로 ${newlyUnlocked}자 추가! 누적 ${totalUnlocked.toLocaleString('ko-KR')} / ${TOTAL_CHARS_COUNT.toLocaleString('ko-KR')}자`;
  } else {
    els.resultCodexSummary.textContent = `누적 ${totalUnlocked.toLocaleString('ko-KR')} / ${TOTAL_CHARS_COUNT.toLocaleString('ko-KR')}자 정복 중`;
  }
  const totalPct = Math.min(100, Math.round((totalUnlocked / TOTAL_CHARS_COUNT) * 100));
  els.resultProgressFill.style.width = `${totalPct}%`;

  showScreen('result');
  refreshStartProgress();
  animateScoreCountUp(session.score);
  screenFx.spawnResultCelebration();
  sound.playFanfare();
}

async function copyTextSafely(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 인앱 브라우저에서 권한 거부 시 textarea 폴백 사용
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.top = '0';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  document.body.removeChild(textarea);
  return copied;
}

async function handleShareResult() {
  sound.unlock();
  sound.playClick();

  const summary = lastShareSummary || {
    title: '꾸준한 선비',
    brainAge: 36,
    totalUnlocked: getUnlockedCount(),
  };

  const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const shareUrl = isHttp ? window.location.href.split('#')[0] : '';
  const suffix = isHttp ? `👉 ${shareUrl}` : '👉 톡톡 100자문';
  const message = `📜 [톡톡 100자문] ${codexState.nickname}님이 오늘 '${summary.title}' 했습니다! (두뇌 나이 ${summary.brainAge}세 · 누적 ${summary.totalUnlocked}/${TOTAL_CHARS_COUNT}자 정복) ${suffix}`;

  const copied = await copyTextSafely(message);
  if (copied) {
    showToast('결과가 복사되었습니다! 카톡방에 붙여넣기 하세요', 2000);
  } else {
    showToast('공유 창에서 결과를 전달해 보세요', 2000);
  }

  if (typeof navigator.share === 'function') {
    try {
      const shareData = isHttp
        ? { title: '톡톡 100자문', text: message, url: shareUrl }
        : { title: '톡톡 100자문', text: message };
      await navigator.share(shareData);
    } catch (err) {
      if (err && err.name !== 'AbortError' && !copied) {
        showToast('결과 복사에 실패했습니다. 다시 눌러주세요', 2000);
      }
    }
  }
}

// ============================================================================
// 100자 도감 화면
// ============================================================================

function openCodex(fromScreen) {
  sound.playClick();
  previousScreenBeforeCodex = fromScreen;
  activeCodexPackId = codexState.selectedPackId || 'cheoja-1';
  resetClearCodexButton();
  void renderCodex();
  showScreen('codex');
}

function renderCodexTabs() {
  if (!els.codexTabs) return;
  els.codexTabs.innerHTML = '';
  for (const meta of PACK_CATALOG) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `codex-tab${meta.id === activeCodexPackId ? ' is-active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(meta.id === activeCodexPackId));
    btn.textContent = meta.shortTitle;
    btn.addEventListener('click', () => {
      sound.playClick();
      activeCodexPackId = meta.id;
      void renderCodex();
    });
    els.codexTabs.appendChild(btn);
  }
}

async function renderCodex() {
  const unlockedSet = new Set(codexState.unlockedSlots);
  const total = unlockedSet.size;
  els.codexCount.textContent = `${total.toLocaleString('ko-KR')} / ${TOTAL_CHARS_COUNT.toLocaleString('ko-KR')}자`;

  renderCodexTabs();
  const meta = getPackMeta(activeCodexPackId);
  const items = await loadPack(meta.id);

  els.codexList.innerHTML = '';

  const titleEl = document.createElement('h3');
  titleEl.className = 'codex-group-title';
  titleEl.textContent = `${meta.title} · ${meta.desc}`;
  els.codexList.appendChild(titleEl);

  for (const phrase of items) {
    let phraseUnlocked = 0;
    const cellsHtml = phrase.chars
      .map((c, idx) => {
        const unlocked = unlockedSet.has(`${phrase.id}:${idx}`);
        if (unlocked) phraseUnlocked += 1;
        return `
          <div class="codex-cell ${unlocked ? 'is-unlocked' : ''}">
            <span class="codex-cell-hanja">${unlocked ? c.hanja : '?'}</span>
            <span class="codex-cell-eum">${c.eum}</span>
          </div>
        `;
      })
      .join('');

    const card = document.createElement('article');
    card.className = 'codex-card';
    card.innerHTML = `
      <div class="codex-card-top">
        <span class="codex-card-num">${phrase.id}번 · ${phrase.word}</span>
        <span class="codex-card-status">${phraseUnlocked === 4 ? '정복 완료' : `${phraseUnlocked} / 4자`}</span>
      </div>
      <div class="codex-stamps">${cellsHtml}</div>
      <p class="codex-meaning">${phrase.meaning}</p>
    `;
    els.codexList.appendChild(card);
  }
}

function resetClearCodexButton() {
  if (clearCodexArmTimerId) {
    window.clearTimeout(clearCodexArmTimerId);
    clearCodexArmTimerId = null;
  }
  els.btnClearCodex.classList.remove('is-confirming');
  els.btnClearCodex.textContent = '도감 기록 비우기';
}

function handleClearCodex() {
  sound.playClick();
  if (!els.btnClearCodex.classList.contains('is-confirming')) {
    els.btnClearCodex.classList.add('is-confirming');
    els.btnClearCodex.textContent = '정말 비우시려면 한 번 더 누르세요';
    clearCodexArmTimerId = window.setTimeout(resetClearCodexButton, 3500);
    return;
  }

  codexState = {
    ...codexState,
    unlockedSlots: [],
    completedPhrases: [],
    todayDate: getTodayDateKey(),
  };
  saveCodexState();
  void syncProgressToCloud(codexState, getStageInfo(0).level);
  resetClearCodexButton();
  renderCodex();
  refreshStartProgress();
  showToast('도감 기록을 새로 비웠습니다', 2000);
}

// ============================================================================
// 사용자 이름 관리, 프로그램 공유 안내, 명시적 종료
// ============================================================================

function openNicknameModal() {
  sound.playClick();
  els.inputNickname.value = codexState.nickname;
  els.nicknameError.hidden = true;
  els.modalNickname.hidden = false;
  window.setTimeout(() => {
    els.inputNickname.focus();
  }, 60);
}

function closeNicknameModal() {
  els.modalNickname.hidden = true;
}

function handleSaveNickname() {
  const cleaned = els.inputNickname.value.trim().replace(/\s+/g, ' ').slice(0, 12);
  if (cleaned.length < 2) {
    els.nicknameError.hidden = false;
    els.inputNickname.focus();
    return;
  }

  sound.playClick();
  codexState.nickname = cleaned;
  saveCodexState();

  const stage = getStageInfo(getUnlockedCount());
  void syncProgressToCloud(codexState, stage.level);

  els.welcomeNicknameDisplay.textContent = cleaned;
  refreshStartProgress();
  if (currentScreen === 'share') {
    els.sharePreviewText.textContent = getProgramShareContent().message;
  }
  closeNicknameModal();
  showToast(`새 이름 '${cleaned}'이 저장되었습니다`, 2000);
}

function getProgramShareContent() {
  const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const shareUrl = isHttp ? window.location.origin + '/' : 'https://lett-100.pages.dev/';
  const count = getUnlockedCount();
  const stage = getStageInfo(count);
  const message = `📜 [톡톡 100자문 - 하루 1분 두뇌 건강 퍼즐]\n${codexState.nickname}님이 추천합니다! (${stage.label} · ${count}/${TOTAL_CHARS_COUNT}자 정복 중)\n천자문·사자성어·생활한자 2,000자를 손끝으로 톡톡 눌러 맞히는 두뇌 퍼즐, 앱 설치 없이 바로 해보세요!\n👉 ${shareUrl}`;
  return { shareUrl, message };
}

function openShareScreen(fromScreen) {
  sound.playClick();
  previousScreenBeforeShare = fromScreen;
  els.sharePreviewText.textContent = getProgramShareContent().message;
  showScreen('share');
}

async function handleProgramShareCopy() {
  sound.unlock();
  sound.playClick();
  const { message } = getProgramShareContent();
  const copied = await copyTextSafely(message);
  if (copied) {
    showToast('주소와 안내문이 복사되었습니다! 카톡방에 붙여넣기 하세요', 2200);
  } else {
    showToast('복사에 실패했습니다. 안내 글을 길게 눌러 복사해 주세요', 2200);
  }
}

async function handleProgramShareNative() {
  sound.unlock();
  sound.playClick();
  const { shareUrl, message } = getProgramShareContent();
  const copied = await copyTextSafely(message);

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: '톡톡 100자문 - 하루 1분 두뇌 건강 퍼즐',
        text: message,
        url: shareUrl,
      });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  if (copied) {
    showToast('주소와 안내문이 복사되었습니다! 카톡방에 붙여넣기 하세요', 2200);
  } else {
    showToast('아래 [주소·안내문 복사하기]를 눌러 공유해 보세요', 2200);
  }
}

function handleDirectExit() {
  sound.playClick();
  const count = getUnlockedCount();
  const stage = getStageInfo(count);
  const days = Math.max(1, codexState.visitDays || 1);

  saveCodexState();
  void syncProgressToCloud(codexState, stage.level);

  els.goodbyeSummaryText.textContent = `${codexState.nickname}님 · 출석 ${days}일차 · ${stage.label} (${count}/${TOTAL_CHARS_COUNT}자 정복 · 누적 ${codexState.totalScore || 0}점)`;
  if (els.goodbyeNoteText) {
    els.goodbyeNoteText.innerHTML = '모든 기록이 안전하게 저장되었습니다.<br>아래 버튼을 누르거나 창을 닫아 종료해 주세요.';
  }
  exitFullscreen();
  showScreen('goodbye');
}

function tryCloseBrowserWindow() {
  sound.playClick();
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';

  // 1. 카카오톡 인앱 브라우저 닫기 시도
  if (/KAKAOTALK/i.test(ua)) {
    try {
      window.location.href = 'kakaotalk://inappbrowser/close';
    } catch {
      // 무시
    }
  }

  // 2. 일반 브라우저 / 팝업 / 웹뷰 창 닫기 시도
  try {
    window.open('', '_self');
    window.close();
  } catch {
    // 무시
  }

  // 3. 브라우저 보안 정책으로 닫히지 않은 경우 안내
  window.setTimeout(() => {
    if (!window.closed) {
      if (els.goodbyeNoteText) {
        els.goodbyeNoteText.innerHTML =
          '브라우저 보안 정책상 자동으로 창이 닫히지 않았습니다.<br><strong>화면 상단/하단의 닫기(X) 또는 뒤로가기</strong>를 눌러 종료해 주세요.';
      }
      showToast('창 상단/하단의 닫기(X)를 눌러 종료해 주세요', 2600);
    }
  }, 260);
}

// ============================================================================
// 관리자용 방문자 현황 통계 화면 ([창 닫고 종료하기] 5초 이상 길게 누르기)
// ============================================================================

function openStatsScreen() {
  sound.playClick();
  showScreen('stats');
  void loadAndRenderStats();
}

function renderStatsRows(container, rows, emptyText, mapper) {
  if (!container) return;
  container.innerHTML = '';
  if (!rows || rows.length === 0) {
    const li = document.createElement('li');
    li.className = 'stats-row';
    const span = document.createElement('span');
    span.className = 'stats-row-main';
    span.textContent = emptyText;
    li.appendChild(span);
    container.appendChild(li);
    return;
  }
  for (const row of rows) {
    const { main, sub } = mapper(row);
    const li = document.createElement('li');
    li.className = 'stats-row';
    const mainEl = document.createElement('span');
    mainEl.className = 'stats-row-main';
    mainEl.textContent = main;
    const subEl = document.createElement('span');
    subEl.className = 'stats-row-sub';
    subEl.textContent = sub;
    li.appendChild(mainEl);
    li.appendChild(subEl);
    container.appendChild(li);
  }
}

async function loadAndRenderStats() {
  if (!els.statsStatusMsg || !els.statsSummaryGrid) return;
  els.statsStatusMsg.hidden = false;
  els.statsStatusMsg.textContent = '방문자 통계를 불러오는 중입니다...';
  els.statsSummaryGrid.hidden = true;

  const res = await fetchVisitorStats();
  if (!res || !res.configured) {
    els.statsStatusMsg.textContent = '클라우드(Supabase) 연결이 설정되지 않았습니다.';
    renderStatsRows(els.statsActiveList, [], '표시할 데이터가 없습니다.', () => ({ main: '', sub: '' }));
    renderStatsRows(els.statsRecentList, [], '표시할 데이터가 없습니다.', () => ({ main: '', sub: '' }));
    return;
  }

  if (res.error) {
    els.statsStatusMsg.textContent = `통계 조회 실패: ${res.error}`;
    return;
  }

  els.statsStatusMsg.hidden = true;
  els.statsSummaryGrid.hidden = false;
  if (els.statsDateBadge) {
    els.statsDateBadge.textContent = res.todayKst || '오늘';
  }

  const s = res.summary || {};
  els.statTodayUnique.textContent = `${s.todayUniqueVisitors || 0}명`;
  els.statTodayNew.textContent = `${s.todayNewVisitors || 0}명`;
  els.statTodayGames.textContent = `${s.todayGamesCompleted || 0}판`;
  els.statTotalPlayers.textContent = `${s.totalPlayers || 0}명`;

  renderStatsRows(
    els.statsActiveList,
    res.todayPlayers,
    '오늘 활동한 사용자가 아직 없습니다.',
    (p) => ({
      main: `${p.nickname} · ${p.unlockedCount}자`,
      sub: `오늘 ${p.todayRounds}판 · 최고 ${p.bestScore}점 · 접속 ${p.visitCount}회`,
    })
  );

  renderStatsRows(
    els.statsRecentList,
    res.recentVisits,
    '접속 로그가 없습니다.',
    (v) => ({
      main: `${v.nickname}${v.isFirst ? ' (신규)' : ''} · ${v.unlockedCount}자`,
      sub: `${v.dateKst.slice(5)} ${v.timeKst} · ${v.viewport}`,
    })
  );
}

// ============================================================================
// 이벤트 연결 & 카톡 인앱 브라우저 방어 초기화
// ============================================================================

function bindEvents() {
  // 첫 터치 시 Web Audio Context 자동 잠금 해제
  const unlockOnce = () => {
    sound.unlock();
  };
  document.addEventListener('pointerdown', unlockOnce, { passive: true, once: true });
  document.addEventListener('touchstart', unlockOnce, { passive: true, once: true });

  // iOS/카톡 인앱 브라우저 핀치 확대 및 길게 누르기 메뉴 차단
  document.addEventListener('gesturestart', (e) => {
    e.preventDefault();
  });
  els.bubbleStage.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  // 게임판 방울 단일 터치 (원탭) — 즉각 반응을 위해 pointerdown 처리
  els.bubbleStage.addEventListener('pointerdown', (e) => {
    if (currentScreen !== 'game' || session.isAdvancing) return;
    if (e.button !== undefined && e.button !== 0) return;
    sound.unlock();
    const hit = physics.findBubbleAt(e.clientX, e.clientY);
    if (hit) {
      e.preventDefault();
      handleBubbleTap(hit);
    } else {
      physics.spawnWaterRipple(e.clientX, e.clientY);
      sound.playWaterTap();
    }
  });

  // 키보드(접근성) 엔터/스페이스 클릭 지원 (pointerdown 중복 방지)
  els.bubbleLayer.addEventListener('click', (e) => {
    if (e.detail !== 0) return;
    const btn = e.target.closest('.bubble');
    if (!btn) return;
    const matched = physics.bubbles.find((b) => b.el === btn && b.active);
    if (matched) {
      handleBubbleTap(matched);
    }
  });

  // 시작 화면 버튼 & 사용자 이름/권 선택/공유/종료
  if (els.selectPack) {
    els.selectPack.addEventListener('change', () => {
      sound.playClick();
      codexState.selectedPackId = els.selectPack.value;
      saveCodexState();
      refreshStartProgress();
      void loadPack(codexState.selectedPackId);
    });
  }
  els.btnEditNickname.addEventListener('click', openNicknameModal);
  els.btnModeEasy.addEventListener('click', () => startRound('easy'));
  els.btnModeHard.addEventListener('click', () => startRound('hard'));
  els.btnOpenCodex.addEventListener('click', () => openCodex('start'));
  els.btnOpenShare.addEventListener('click', () => openShareScreen('start'));
  els.btnExitApp.addEventListener('click', handleDirectExit);

  // 소리 켜기/끄기 토글
  const toggleSound = () => {
    sound.setEnabled(!sound.isEnabled());
    syncSoundButtons();
    if (sound.isEnabled()) {
      sound.playClick();
    }
  };
  els.btnSoundStart.addEventListener('click', toggleSound);
  els.btnSoundGame.addEventListener('click', toggleSound);

  // 게임 상단 및 등불 / 전체 화면 버튼
  els.btnLanternHint.addEventListener('click', handleLanternHint);
  els.btnFullscreenGame.addEventListener('click', toggleFullscreen);
  els.btnGameHome.addEventListener('click', () => {
    sound.playClick();
    exitFullscreen();
    refreshStartProgress();
    showScreen('start');
  });

  // 결과 화면 버튼
  els.btnShare.addEventListener('click', handleShareResult);
  els.btnNextRound.addEventListener('click', () => startRound(session.mode));
  els.btnResultCodex.addEventListener('click', () => openCodex('result'));
  els.btnResultHome.addEventListener('click', () => {
    sound.playClick();
    refreshStartProgress();
    showScreen('start');
  });
  els.btnResultExit.addEventListener('click', handleDirectExit);

  // 공유 화면 버튼
  els.btnCloseShare.addEventListener('click', () => {
    sound.playClick();
    showScreen(previousScreenBeforeShare);
  });
  els.btnShareProgramNative.addEventListener('click', handleProgramShareNative);
  els.btnShareProgramCopy.addEventListener('click', handleProgramShareCopy);

  // 첫 방문 환영 모달
  els.btnWelcomeRename.addEventListener('click', openNicknameModal);
  els.btnWelcomeStart.addEventListener('click', () => {
    sound.unlock();
    sound.playClick();
    codexState.hasSeenWelcome = true;
    saveCodexState();
    void syncProgressToCloud(codexState, getStageInfo(getUnlockedCount()).level);
    els.modalWelcome.hidden = true;
    refreshStartProgress();
  });

  // 닉네임 수정 모달
  els.btnRandomNickname.addEventListener('click', () => {
    sound.playClick();
    els.inputNickname.value = generateRandomNickname();
    els.nicknameError.hidden = true;
  });
  els.btnCancelNickname.addEventListener('click', () => {
    sound.playClick();
    closeNicknameModal();
  });
  els.btnSaveNickname.addEventListener('click', handleSaveNickname);
  els.inputNickname.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveNickname();
    }
  });

  // 종료 인사 화면 창 닫기 (일반 클릭) & 5초 이상 길게 누르면 방문자 통계 화면
  if (els.btnCloseWindow) {
    const HOLD_MS = 5000;
    let holdTimerId = null;
    let holdProgressId = null;
    let holdStartAt = 0;
    let longPressTriggered = false;

    const clearHoldState = () => {
      if (holdTimerId) {
        window.clearTimeout(holdTimerId);
        holdTimerId = null;
      }
      if (holdProgressId) {
        window.clearInterval(holdProgressId);
        holdProgressId = null;
      }
      els.btnCloseWindow.style.setProperty('--hold-pct', '0%');
    };

    const startHold = (e) => {
      if (e.type === 'mousedown' && e.button !== 0) return;
      clearHoldState();
      longPressTriggered = false;
      holdStartAt = performance.now();

      holdProgressId = window.setInterval(() => {
        const elapsed = performance.now() - holdStartAt;
        if (elapsed >= 1200) {
          const pct = Math.min(100, Math.round(((elapsed - 1200) / (HOLD_MS - 1200)) * 100));
          els.btnCloseWindow.style.setProperty('--hold-pct', `${pct}%`);
        }
      }, 80);

      holdTimerId = window.setTimeout(() => {
        clearHoldState();
        longPressTriggered = true;
        openStatsScreen();
      }, HOLD_MS);
    };

    els.btnCloseWindow.addEventListener('pointerdown', startHold);
    els.btnCloseWindow.addEventListener('pointerup', clearHoldState);
    els.btnCloseWindow.addEventListener('pointerleave', clearHoldState);
    els.btnCloseWindow.addEventListener('pointercancel', clearHoldState);
    els.btnCloseWindow.addEventListener('contextmenu', (e) => e.preventDefault());
    els.btnCloseWindow.addEventListener('click', (e) => {
      if (longPressTriggered) {
        e.preventDefault();
        longPressTriggered = false;
        return;
      }
      tryCloseBrowserWindow();
    });
  }

  if (els.btnRefreshStats) {
    els.btnRefreshStats.addEventListener('click', () => {
      sound.playClick();
      void loadAndRenderStats();
    });
  }
  if (els.btnCloseStats) {
    els.btnCloseStats.addEventListener('click', () => {
      sound.playClick();
      showScreen('goodbye');
    });
  }
  els.btnReopenApp.addEventListener('click', () => {
    sound.playClick();
    refreshStartProgress();
    showScreen('start');
  });

  // 도감 화면 버튼
  els.btnCloseCodex.addEventListener('click', () => {
    sound.playClick();
    resetClearCodexButton();
    showScreen(previousScreenBeforeCodex);
  });
  els.btnClearCodex.addEventListener('click', handleClearCodex);

  // 화면 크기 및 전체 화면 상태 변경 대응
  const handleLayoutChange = () => {
    syncFullscreenButton();
    screenFx.measure();
    if (currentScreen === 'game') {
      physics.resize();
    }
  };
  window.addEventListener('resize', handleLayoutChange);
  document.addEventListener('fullscreenchange', handleLayoutChange);
  document.addEventListener('webkitfullscreenchange', handleLayoutChange);
}

async function hydrateFromCloud() {
  if (!isSupabaseConfigured()) return;
  const cloud = await fetchCloudProgress();
  if (!cloud) return;

  const migratedCloud = migrateLegacyProgress(
    Array.isArray(cloud.unlocked_slots) ? cloud.unlocked_slots : [],
    Array.isArray(cloud.completed_phrases) ? cloud.completed_phrases : [],
    1
  );
  const slotSet = new Set(codexState.unlockedSlots);
  migratedCloud.unlockedSlots.forEach((s) => {
    if (typeof s === 'string') slotSet.add(s);
  });

  const phraseSet = new Set(codexState.completedPhrases);
  migratedCloud.completedPhrases.forEach((id) => {
    if (Number.isFinite(id)) phraseSet.add(id);
  });

  codexState.unlockedSlots = Array.from(slotSet);
  codexState.completedPhrases = Array.from(phraseSet);
  if (typeof cloud.nickname === 'string' && cloud.nickname.trim().length >= 2) {
    codexState.nickname = cloud.nickname.trim().slice(0, 12);
  }
  if (Number.isFinite(cloud.visit_days)) {
    codexState.visitDays = Math.max(codexState.visitDays || 1, cloud.visit_days);
  }
  if (Number.isFinite(cloud.visit_count)) {
    codexState.visitCount = Math.max(codexState.visitCount || 1, cloud.visit_count);
  }
  if (Number.isFinite(cloud.total_games)) {
    codexState.totalGames = Math.max(codexState.totalGames || 0, cloud.total_games);
  }
  if (Number.isFinite(cloud.total_play_sec)) {
    codexState.totalPlaySec = Math.max(codexState.totalPlaySec || 0, cloud.total_play_sec);
  }
  if (Number.isFinite(cloud.total_correct)) {
    codexState.totalCorrect = Math.max(codexState.totalCorrect || 0, cloud.total_correct);
  }
  if (Number.isFinite(cloud.total_mistakes)) {
    codexState.totalMistakes = Math.max(codexState.totalMistakes || 0, cloud.total_mistakes);
  }
  if (cloud.today_date === getTodayDateKey() && Number.isFinite(cloud.today_rounds)) {
    codexState.todayRounds = Math.max(codexState.todayRounds || 0, cloud.today_rounds);
  }
  if (Number.isFinite(cloud.total_score)) {
    codexState.totalScore = Math.max(codexState.totalScore || 0, cloud.total_score);
  }
  if (Number.isFinite(cloud.best_score)) {
    codexState.bestScore = Math.max(codexState.bestScore || 0, cloud.best_score);
  }
  saveCodexState();
  refreshStartProgress();
  if (currentScreen === 'codex') {
    renderCodex();
  }
}

function init() {
  const showFirstVisitWelcome = recordSessionVisit();
  initPackSelector();
  syncSoundButtons();
  syncFullscreenButton();
  refreshStartProgress();
  bindEvents();
  showScreen('start');
  void loadPack(codexState.selectedPackId);

  if (showFirstVisitWelcome) {
    els.welcomeNicknameDisplay.textContent = codexState.nickname;
    els.modalWelcome.hidden = false;
  }

  void hydrateFromCloud();
}

init();
