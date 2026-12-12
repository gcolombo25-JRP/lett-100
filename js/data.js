// ============================================================================
// 톡톡 100자문 — 500구절 2,000자 동적 팩 카탈로그 + 경량 파서 + 오답 풀 + 호칭/단계
// ============================================================================

export const PACK_CATALOG = [
  {
    id: 'cheoja-1',
    group: '천자문',
    title: '천자문 1권',
    shortTitle: '천자문 1',
    desc: '천지현황 ~ 시찬고양 (1~50구)',
    startId: 1,
    count: 50,
    loader: () => import('./packs/cheoja-1.js'),
  },
  {
    id: 'cheoja-2',
    group: '천자문',
    title: '천자문 2권',
    shortTitle: '천자문 2',
    desc: '경행유현 ~ 축물의이 (51~100구)',
    startId: 51,
    count: 50,
    loader: () => import('./packs/cheoja-2.js'),
  },
  {
    id: 'cheoja-3',
    group: '천자문',
    title: '천자문 3권',
    shortTitle: '천자문 3',
    desc: '견지아조 ~ 용군최정 (101~150구)',
    startId: 101,
    count: 50,
    loader: () => import('./packs/cheoja-3.js'),
  },
  {
    id: 'cheoja-4',
    group: '천자문',
    title: '천자문 4권',
    shortTitle: '천자문 4',
    desc: '선위사막 ~ 속이원장 (151~200구)',
    startId: 151,
    count: 50,
    loader: () => import('./packs/cheoja-4.js'),
  },
  {
    id: 'cheoja-5',
    group: '천자문',
    title: '천자문 5권',
    shortTitle: '천자문 5',
    desc: '구선찬반 ~ 언재호야 (201~250구)',
    startId: 201,
    count: 50,
    loader: () => import('./packs/cheoja-5.js'),
  },
  {
    id: 'idioms-1',
    group: '사자성어',
    title: '사자성어 1권',
    shortTitle: '성어 1',
    desc: '생활 필수 사자성어 (45선)',
    startId: 251,
    count: 45,
    loader: () => import('./packs/idioms-1.js'),
  },
  {
    id: 'idioms-2',
    group: '사자성어',
    title: '사자성어 2권',
    shortTitle: '성어 2',
    desc: '삶의 지혜·처세 사자성어 (40선)',
    startId: 296,
    count: 40,
    loader: () => import('./packs/idioms-2.js'),
  },
  {
    id: 'idioms-3',
    group: '사자성어',
    title: '사자성어 3권',
    shortTitle: '성어 3',
    desc: '고사·학문 사자성어 (40선)',
    startId: 336,
    count: 40,
    loader: () => import('./packs/idioms-3.js'),
  },
  {
    id: 'life-1',
    group: '생활한자',
    title: '생활한자 1권',
    shortTitle: '생활 1',
    desc: '자연·계절·시간·방위 (45선)',
    startId: 376,
    count: 45,
    loader: () => import('./packs/life-1.js'),
  },
  {
    id: 'life-2',
    group: '생활한자',
    title: '생활한자 2권',
    shortTitle: '생활 2',
    desc: '가족·건강·마음·일상 (40선)',
    startId: 421,
    count: 40,
    loader: () => import('./packs/life-2.js'),
  },
  {
    id: 'life-3',
    group: '생활한자',
    title: '생활한자 3권',
    shortTitle: '생활 3',
    desc: '사회·경제·배움·교양 (40선)',
    startId: 461,
    count: 40,
    loader: () => import('./packs/life-3.js'),
  },
];

export const TOTAL_PHRASES_COUNT = PACK_CATALOG.reduce((sum, p) => sum + p.count, 0); // 500
export const TOTAL_CHARS_COUNT = TOTAL_PHRASES_COUNT * 4; // 2000

const packCache = new Map();

export function getPackMeta(packId) {
  return PACK_CATALOG.find((p) => p.id === packId) || PACK_CATALOG[0];
}

export function parsePhrasePack(packMeta, rows) {
  return rows.map((row, idx) => {
    const [hanja, word, meaning] = row.split('|');
    const hanjaChars = Array.from(hanja);
    const eumChars = Array.from(word);
    return {
      id: packMeta.startId + idx,
      packId: packMeta.id,
      category: packMeta.title,
      word,
      hanja,
      meaning,
      chars: hanjaChars.map((h, i) => ({
        hanja: h,
        eum: eumChars[i] || '',
      })),
    };
  });
}

export async function loadPack(packId) {
  const meta = getPackMeta(packId);
  if (packCache.has(meta.id)) {
    return packCache.get(meta.id);
  }
  const mod = await meta.loader();
  const parsed = parsePhrasePack(meta, mod.default || []);
  packCache.set(meta.id, parsed);
  return parsed;
}

export function getCachedPack(packId) {
  const meta = getPackMeta(packId);
  return packCache.get(meta.id) || [];
}

/**
 * 구버전(v1.2.0: 1~25구절 100자) 진행 데이터를 신규 500구절(1~500) 체계로 무손실 변환한다.
 * - ID 1~10(천자문 명구) -> ID 1~10 (슬롯 0~39 유지)
 * - ID 11~25(생활 사자성어 15선) -> ID 251~265 (슬롯 40~99 -> 1000~1059)
 */
export function migrateLegacyProgress(unlockedSlots = [], completedPhrases = [], schemaVersion = 1) {
  if (schemaVersion >= 2) {
    return { unlockedSlots, completedPhrases, migrated: false };
  }
  const nextSlots = new Set();
  for (const s of unlockedSlots) {
    if (typeof s === 'string' && s.includes(':')) {
      const [pidStr, slotStr] = s.split(':');
      const pid = Number(pidStr);
      const slot = Number(slotStr);
      if (Number.isInteger(pid) && Number.isInteger(slot)) {
        const mappedPid = pid >= 11 && pid <= 25 ? 251 + (pid - 11) : pid;
        nextSlots.add(`${mappedPid}:${slot}`);
      }
    }
  }
  const nextCompleted = new Set();
  for (const id of completedPhrases) {
    const n = Number(id);
    if (!Number.isInteger(n) || n < 1) continue;
    if (n >= 11 && n <= 25) {
      nextCompleted.add(251 + (n - 11));
    } else {
      nextCompleted.add(n);
    }
  }
  return {
    unlockedSlots: Array.from(nextSlots),
    completedPhrases: Array.from(nextCompleted).sort((a, b) => a - b),
    migrated: true,
  };
}

// 오답 한자 풀 (중복 없는 116자)
export const DISTRACTOR_POOL = [
  { hanja: '山', eum: '산' },
  { hanja: '川', eum: '천' },
  { hanja: '水', eum: '수' },
  { hanja: '火', eum: '화' },
  { hanja: '木', eum: '목' },
  { hanja: '金', eum: '금' },
  { hanja: '土', eum: '토' },
  { hanja: '風', eum: '풍' },
  { hanja: '雪', eum: '설' },
  { hanja: '春', eum: '춘' },
  { hanja: '夏', eum: '하' },
  { hanja: '江', eum: '강' },
  { hanja: '海', eum: '해' },
  { hanja: '湖', eum: '호' },
  { hanja: '林', eum: '림' },
  { hanja: '森', eum: '삼' },
  { hanja: '竹', eum: '죽' },
  { hanja: '松', eum: '송' },
  { hanja: '梅', eum: '매' },
  { hanja: '蘭', eum: '란' },
  { hanja: '菊', eum: '국' },
  { hanja: '草', eum: '초' },
  { hanja: '葉', eum: '엽' },
  { hanja: '樹', eum: '수' },
  { hanja: '根', eum: '근' },
  { hanja: '枝', eum: '지' },
  { hanja: '靑', eum: '청' },
  { hanja: '白', eum: '백' },
  { hanja: '紅', eum: '홍' },
  { hanja: '黑', eum: '흑' },
  { hanja: '綠', eum: '록' },
  { hanja: '紫', eum: '자' },
  { hanja: '南', eum: '남' },
  { hanja: '北', eum: '북' },
  { hanja: '左', eum: '좌' },
  { hanja: '右', eum: '우' },
  { hanja: '前', eum: '전' },
  { hanja: '後', eum: '후' },
  { hanja: '內', eum: '내' },
  { hanja: '外', eum: '외' },
  { hanja: '高', eum: '고' },
  { hanja: '低', eum: '저' },
  { hanja: '長', eum: '장' },
  { hanja: '短', eum: '단' },
  { hanja: '小', eum: '소' },
  { hanja: '少', eum: '소' },
  { hanja: '新', eum: '신' },
  { hanja: '舊', eum: '구' },
  { hanja: '古', eum: '고' },
  { hanja: '今', eum: '금' },
  { hanja: '朝', eum: '조' },
  { hanja: '夕', eum: '석' },
  { hanja: '晝', eum: '주' },
  { hanja: '夜', eum: '야' },
  { hanja: '光', eum: '광' },
  { hanja: '明', eum: '명' },
  { hanja: '暗', eum: '암' },
  { hanja: '星', eum: '성' },
  { hanja: '空', eum: '공' },
  { hanja: '心', eum: '심' },
  { hanja: '意', eum: '의' },
  { hanja: '情', eum: '정' },
  { hanja: '愛', eum: '애' },
  { hanja: '信', eum: '신' },
  { hanja: '義', eum: '의' },
  { hanja: '禮', eum: '례' },
  { hanja: '智', eum: '지' },
  { hanja: '忠', eum: '충' },
  { hanja: '孝', eum: '효' },
  { hanja: '仁', eum: '인' },
  { hanja: '德', eum: '덕' },
  { hanja: '道', eum: '도' },
  { hanja: '理', eum: '리' },
  { hanja: '法', eum: '법' },
  { hanja: '正', eum: '정' },
  { hanja: '直', eum: '직' },
  { hanja: '眞', eum: '진' },
  { hanja: '美', eum: '미' },
  { hanja: '樂', eum: '락' },
  { hanja: '喜', eum: '희' },
  { hanja: '怒', eum: '노' },
  { hanja: '哀', eum: '애' },
  { hanja: '安', eum: '안' },
  { hanja: '平', eum: '평' },
  { hanja: '康', eum: '강' },
  { hanja: '壽', eum: '수' },
  { hanja: '富', eum: '부' },
  { hanja: '貴', eum: '귀' },
  { hanja: '榮', eum: '영' },
  { hanja: '華', eum: '화' },
  { hanja: '吉', eum: '길' },
  { hanja: '祥', eum: '상' },
  { hanja: '慶', eum: '경' },
  { hanja: '龍', eum: '용' },
  { hanja: '虎', eum: '호' },
  { hanja: '鳳', eum: '봉' },
  { hanja: '鶴', eum: '학' },
  { hanja: '龜', eum: '구' },
  { hanja: '魚', eum: '어' },
  { hanja: '蝶', eum: '접' },
  { hanja: '人', eum: '인' },
  { hanja: '民', eum: '민' },
  { hanja: '王', eum: '왕' },
  { hanja: '君', eum: '군' },
  { hanja: '子', eum: '자' },
  { hanja: '父', eum: '부' },
  { hanja: '母', eum: '모' },
  { hanja: '兄', eum: '형' },
  { hanja: '弟', eum: '제' },
  { hanja: '友', eum: '우' },
  { hanja: '師', eum: '사' },
  { hanja: '學', eum: '학' },
  { hanja: '書', eum: '서' },
  { hanja: '詩', eum: '시' },
  { hanja: '文', eum: '문' },
  { hanja: '字', eum: '자' },
];

export function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * 현재 문제의 정답 글자(한자/음)와 겹치지 않는 오답 방울 후보를 뽑는다.
 */
export function getDistractorsForPhrase(phrase, count) {
  const forbiddenHanja = new Set(phrase.chars.map((c) => c.hanja));
  const forbiddenEum = new Set(phrase.chars.map((c) => c.eum));

  // 기본 오답 풀 + 현재 로드된 팩들의 한자도 함께 섞어 풍부한 오답 생성
  const pool = [...DISTRACTOR_POOL];
  for (const packPhrases of packCache.values()) {
    for (const p of packPhrases) {
      for (const ch of p.chars) {
        pool.push(ch);
      }
    }
  }

  const candidates = shuffleArray(pool);
  const picked = [];
  const pickedEum = new Set();

  for (const item of candidates) {
    if (forbiddenHanja.has(item.hanja) || forbiddenEum.has(item.eum)) {
      continue;
    }
    if (pickedEum.has(item.eum)) {
      continue;
    }
    picked.push({ hanja: item.hanja, eum: item.eum });
    pickedEum.add(item.eum);
    if (picked.length >= count) {
      break;
    }
  }

  return picked;
}

/**
 * 총점, 완주 시간, 실수 횟수, 난이도를 바탕으로 기분 좋은 오늘의 호칭을 반환한다.
 */
export function getResultTitle({ score, elapsedSec, mistakes, mode }) {
  const effectiveScore = score + (mode === 'hard' ? 40 : 0);

  if (mistakes <= 1 && elapsedSec <= 65 && effectiveScore >= 600) {
    return {
      title: '장원급제',
      subtitle: '막힘없이 척척 풀어낸 눈부신 실력입니다!',
    };
  }
  if (mistakes <= 3 && elapsedSec <= 95 && effectiveScore >= 520) {
    return {
      title: '어사 박문수',
      subtitle: '예리한 눈썰미와 재치가 돋보이십니다!',
    };
  }
  if (mistakes <= 6 && effectiveScore >= 480) {
    return {
      title: '성균관 수재',
      subtitle: '차분하고 정확하게 한자를 꿰뚫어 보셨어요!',
    };
  }
  if (mistakes <= 10) {
    return {
      title: '집현전 학사',
      subtitle: '깊은 내공으로 다섯 구절을 멋지게 채우셨습니다!',
    };
  }
  return {
    title: '꾸준한 선비',
    subtitle: '서두르지 않고 끝까지 완주하신 모습이 최고입니다!',
  };
}

/**
 * 기분 좋은 범위(32세 ~ 48세)의 오늘의 두뇌 반응 나이를 계산한다.
 */
export function calculateBrainAge({ elapsedSec, mistakes, mode }) {
  const base = mode === 'hard' ? 32 : 34;
  const timePenalty = Math.max(0, Math.floor((elapsedSec - 35) / 10));
  const mistakePenalty = mistakes * 1;
  const raw = base + timePenalty + mistakePenalty;
  return Math.max(32, Math.min(48, raw));
}

/**
 * 한글 한 글자의 받침 여부에 따라 '으로' 또는 '로' 조사를 반환한다.
 */
export function withRoJosa(hangulChar) {
  if (!hangulChar) {
    return '로';
  }
  const code = hangulChar.charCodeAt(hangulChar.length - 1);
  if (code < 0xac00 || code > 0xd7a3) {
    return '로';
  }
  const jong = (code - 0xac00) % 28;
  // 받침 없음(0) 또는 ㄹ 받침(8)이면 '로', 그 외는 '으로'
  if (jong === 0 || jong === 8) {
    return '로';
  }
  return '으로';
}

const NICKNAME_PREFIXES = [
  '청풍',
  '매화',
  '솔바람',
  '고운',
  '옥빛',
  '한지',
  '달빛',
  '소나무',
  '봄볕',
  '은하',
  '구름',
  '새벽',
  '단풍',
  '맑은',
  '노을',
  '대나무',
];

const NICKNAME_NOUNS = ['선비', '학사', '서생', '벗', '나그네', '지기', '명인', '다객'];

/**
 * 4060 세대가 친숙하게 사용할 수 있는 정갈한 한국어 랜덤 닉네임을 생성한다.
 */
export function generateRandomNickname() {
  const prefix = NICKNAME_PREFIXES[Math.floor(Math.random() * NICKNAME_PREFIXES.length)];
  const noun = NICKNAME_NOUNS[Math.floor(Math.random() * NICKNAME_NOUNS.length)];
  const num = 11 + Math.floor(Math.random() * 89); // 11 ~ 99
  return `${prefix}${noun}${num}`;
}

/**
 * 정복한 글자 수(0~2,000자)에 따라 현재 단계(1~50단계)를 반환한다.
 */
export function getStageInfo(unlockedCount) {
  const count = Math.max(0, Math.min(TOTAL_CHARS_COUNT, Number(unlockedCount) || 0));
  if (count >= TOTAL_CHARS_COUNT) {
    return { level: 50, label: '2,000자 대완성', title: '대제학', isMastered: true };
  }
  const level = Math.min(49, Math.floor(count / 40) + 1);
  if (count >= 1500) {
    return { level, label: `${level}단계`, title: '생활한자 숙달', isMastered: false };
  }
  if (count >= 1000) {
    return { level, label: `${level}단계`, title: '사자성어 탐구', isMastered: false };
  }
  if (count >= 200) {
    return { level, label: `${level}단계`, title: '천자문 정진', isMastered: false };
  }
  if (count >= 40) {
    return { level, label: `${level}단계`, title: '천자문 명구', isMastered: false };
  }
  return { level: 1, label: '1단계', title: '천자문 첫걸음', isMastered: false };
}
