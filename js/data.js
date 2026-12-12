// ============================================================================
// 톡톡 100자문 — 25구절 100자 문제 데이터 + 115자 이상 오답 풀 + 호칭/두뇌 나이 계산
// ============================================================================

export const PHRASES = [
  // --- 전반부 (1~10번: 천자문 대표 명구) ---
  {
    id: 1,
    category: '천자문 명구',
    word: '천지현황',
    hanja: '天地玄黃',
    meaning: '하늘은 검고 땅은 누렇다',
    chars: [
      { hanja: '天', eum: '천' },
      { hanja: '地', eum: '지' },
      { hanja: '玄', eum: '현' },
      { hanja: '黃', eum: '황' },
    ],
  },
  {
    id: 2,
    category: '천자문 명구',
    word: '우주홍황',
    hanja: '宇宙洪荒',
    meaning: '집 우 집 주, 세상은 넓고 거칠다',
    chars: [
      { hanja: '宇', eum: '우' },
      { hanja: '宙', eum: '주' },
      { hanja: '洪', eum: '홍' },
      { hanja: '荒', eum: '황' },
    ],
  },
  {
    id: 3,
    category: '천자문 명구',
    word: '일월영측',
    hanja: '日月盈昃',
    meaning: '해는 차고 달은 기운다',
    chars: [
      { hanja: '日', eum: '일' },
      { hanja: '月', eum: '월' },
      { hanja: '盈', eum: '영' },
      { hanja: '昃', eum: '측' },
    ],
  },
  {
    id: 4,
    category: '천자문 명구',
    word: '진숙열장',
    hanja: '辰宿列張',
    meaning: '별과 별자리가 벌여 베풀어져 있다',
    chars: [
      { hanja: '辰', eum: '진' },
      { hanja: '宿', eum: '숙' },
      { hanja: '列', eum: '열' },
      { hanja: '張', eum: '장' },
    ],
  },
  {
    id: 5,
    category: '천자문 명구',
    word: '한래서왕',
    hanja: '寒來暑往',
    meaning: '추위가 오면 더위가 간다',
    chars: [
      { hanja: '寒', eum: '한' },
      { hanja: '來', eum: '래' },
      { hanja: '暑', eum: '서' },
      { hanja: '往', eum: '왕' },
    ],
  },
  {
    id: 6,
    category: '천자문 명구',
    word: '추수동장',
    hanja: '秋收冬藏',
    meaning: '가을에 거두고 겨울에 저장한다',
    chars: [
      { hanja: '秋', eum: '추' },
      { hanja: '收', eum: '수' },
      { hanja: '冬', eum: '동' },
      { hanja: '藏', eum: '장' },
    ],
  },
  {
    id: 7,
    category: '천자문 명구',
    word: '윤여성세',
    hanja: '閏餘成歲',
    meaning: '남은 날로 윤달을 두어 해를 이룬다',
    chars: [
      { hanja: '閏', eum: '윤' },
      { hanja: '餘', eum: '여' },
      { hanja: '成', eum: '성' },
      { hanja: '歲', eum: '세' },
    ],
  },
  {
    id: 8,
    category: '천자문 명구',
    word: '율려조양',
    hanja: '律呂調陽',
    meaning: '음악의 가락으로 음양을 고른다',
    chars: [
      { hanja: '律', eum: '율' },
      { hanja: '呂', eum: '려' },
      { hanja: '調', eum: '조' },
      { hanja: '陽', eum: '양' },
    ],
  },
  {
    id: 9,
    category: '천자문 명구',
    word: '운등치우',
    hanja: '雲騰致雨',
    meaning: '구름이 올라가 비를 내린다',
    chars: [
      { hanja: '雲', eum: '운' },
      { hanja: '騰', eum: '등' },
      { hanja: '致', eum: '치' },
      { hanja: '雨', eum: '우' },
    ],
  },
  {
    id: 10,
    category: '천자문 명구',
    word: '노결위상',
    hanja: '露結爲霜',
    meaning: '이슬이 맺혀 서리가 된다',
    chars: [
      { hanja: '露', eum: '노' },
      { hanja: '結', eum: '결' },
      { hanja: '爲', eum: '위' },
      { hanja: '霜', eum: '상' },
    ],
  },

  // --- 후반부 (11~25번: 친숙한 생활 사자성어 15선) ---
  {
    id: 11,
    category: '생활 사자성어',
    word: '일석이조',
    hanja: '一石二鳥',
    meaning: '돌 하나를 던져 새 두 마리를 잡는다',
    chars: [
      { hanja: '一', eum: '일' },
      { hanja: '石', eum: '석' },
      { hanja: '二', eum: '이' },
      { hanja: '鳥', eum: '조' },
    ],
  },
  {
    id: 12,
    category: '생활 사자성어',
    word: '고진감래',
    hanja: '苦盡甘來',
    meaning: '고생 끝에 낙이 온다',
    chars: [
      { hanja: '苦', eum: '고' },
      { hanja: '盡', eum: '진' },
      { hanja: '甘', eum: '감' },
      { hanja: '來', eum: '래' },
    ],
  },
  {
    id: 13,
    category: '생활 사자성어',
    word: '다다익선',
    hanja: '多多益善',
    meaning: '많으면 많을수록 더욱 좋다',
    chars: [
      { hanja: '多', eum: '다' },
      { hanja: '多', eum: '다' },
      { hanja: '益', eum: '익' },
      { hanja: '善', eum: '선' },
    ],
  },
  {
    id: 14,
    category: '생활 사자성어',
    word: '유비무환',
    hanja: '有備無患',
    meaning: '미리 준비가 되어 있으면 근심이 없다',
    chars: [
      { hanja: '有', eum: '유' },
      { hanja: '備', eum: '비' },
      { hanja: '無', eum: '무' },
      { hanja: '患', eum: '환' },
    ],
  },
  {
    id: 15,
    category: '생활 사자성어',
    word: '새옹지마',
    hanja: '塞翁之馬',
    meaning: '인생의 길흉화복은 예측하기 어렵다',
    chars: [
      { hanja: '塞', eum: '새' },
      { hanja: '翁', eum: '옹' },
      { hanja: '之', eum: '지' },
      { hanja: '馬', eum: '마' },
    ],
  },
  {
    id: 16,
    category: '생활 사자성어',
    word: '대기만성',
    hanja: '大器晩成',
    meaning: '큰 그릇은 늦게 이루어진다',
    chars: [
      { hanja: '大', eum: '대' },
      { hanja: '器', eum: '기' },
      { hanja: '晩', eum: '만' },
      { hanja: '成', eum: '성' },
    ],
  },
  {
    id: 17,
    category: '생활 사자성어',
    word: '금상첨화',
    hanja: '錦上添花',
    meaning: '비단 위에 꽃을 더하듯 좋은 일에 좋은 일이 겹친다',
    chars: [
      { hanja: '錦', eum: '금' },
      { hanja: '上', eum: '상' },
      { hanja: '添', eum: '첨' },
      { hanja: '花', eum: '화' },
    ],
  },
  {
    id: 18,
    category: '생활 사자성어',
    word: '과유불급',
    hanja: '過猶不及',
    meaning: '지나친 것은 모자람과 같다',
    chars: [
      { hanja: '過', eum: '과' },
      { hanja: '猶', eum: '유' },
      { hanja: '不', eum: '불' },
      { hanja: '及', eum: '급' },
    ],
  },
  {
    id: 19,
    category: '생활 사자성어',
    word: '전화위복',
    hanja: '轉禍爲福',
    meaning: '화가 바뀌어 오히려 복이 된다',
    chars: [
      { hanja: '轉', eum: '전' },
      { hanja: '禍', eum: '화' },
      { hanja: '爲', eum: '위' },
      { hanja: '福', eum: '복' },
    ],
  },
  {
    id: 20,
    category: '생활 사자성어',
    word: '백년해로',
    hanja: '百年偕老',
    meaning: '부부가 백 년을 함께하며 화목하게 늙어간다',
    chars: [
      { hanja: '百', eum: '백' },
      { hanja: '年', eum: '년' },
      { hanja: '偕', eum: '해' },
      { hanja: '老', eum: '로' },
    ],
  },
  {
    id: 21,
    category: '생활 사자성어',
    word: '화기애애',
    hanja: '和氣靄靄',
    meaning: '화목하고 부드러운 기운이 가득하다',
    chars: [
      { hanja: '和', eum: '화' },
      { hanja: '氣', eum: '기' },
      { hanja: '靄', eum: '애' },
      { hanja: '靄', eum: '애' },
    ],
  },
  {
    id: 22,
    category: '생활 사자성어',
    word: '만사형통',
    hanja: '萬事亨通',
    meaning: '모든 일이 뜻대로 잘 풀려 나간다',
    chars: [
      { hanja: '萬', eum: '만' },
      { hanja: '事', eum: '사' },
      { hanja: '亨', eum: '형' },
      { hanja: '通', eum: '통' },
    ],
  },
  {
    id: 23,
    category: '생활 사자성어',
    word: '동문서답',
    hanja: '東問西答',
    meaning: '동쪽을 묻는데 서쪽으로 엉뚱하게 대답한다',
    chars: [
      { hanja: '東', eum: '동' },
      { hanja: '問', eum: '문' },
      { hanja: '西', eum: '서' },
      { hanja: '答', eum: '답' },
    ],
  },
  {
    id: 24,
    category: '생활 사자성어',
    word: '백발백중',
    hanja: '百發百中',
    meaning: '백 번 쏘아 백 번 모두 맞힌다',
    chars: [
      { hanja: '百', eum: '백' },
      { hanja: '發', eum: '발' },
      { hanja: '百', eum: '백' },
      { hanja: '中', eum: '중' },
    ],
  },
  {
    id: 25,
    category: '생활 사자성어',
    word: '자수성가',
    hanja: '自手成家',
    meaning: '자기 힘으로 집안을 일으켜 세운다',
    chars: [
      { hanja: '自', eum: '자' },
      { hanja: '手', eum: '수' },
      { hanja: '成', eum: '성' },
      { hanja: '家', eum: '가' },
    ],
  },
];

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

  const candidates = shuffleArray(DISTRACTOR_POOL);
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
 * 정복한 글자 수(0~100자)에 따라 현재 단계(1단계~5단계, 100자 완성)를 반환한다.
 */
export function getStageInfo(unlockedCount) {
  const count = Math.max(0, Math.min(100, Number(unlockedCount) || 0));
  if (count >= 100) {
    return { level: 6, label: '100자 완성', title: '명예 학사', isMastered: true };
  }
  if (count >= 80) {
    return { level: 5, label: '5단계', title: '생활 사자성어 ③', isMastered: false };
  }
  if (count >= 60) {
    return { level: 4, label: '4단계', title: '생활 사자성어 ②', isMastered: false };
  }
  if (count >= 40) {
    return { level: 3, label: '3단계', title: '생활 사자성어 ①', isMastered: false };
  }
  if (count >= 20) {
    return { level: 2, label: '2단계', title: '천자문 명구', isMastered: false };
  }
  return { level: 1, label: '1단계', title: '천자문 첫걸음', isMastered: false };
}
