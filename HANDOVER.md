# 톡톡 100자문 — 다음 채팅 인계서 (Handover)

## 1. 프로젝트 현황 요약
- **서비스명:** 톡톡 100자문 (기존 `꾹꾹 100자문`에서 `v1.2.0`으로 변경 완료)
- **로컬 경로:** `d:\DVSProject\Games\Lett-100`
- **최신 커밋:** `37cc457` (`main` 브랜치, 작업 트리 깨끗함)
- **GitHub 저장소:** `https://github.com/gcolombo25-JRP/lett-100`
- **라이브 배포 URL:** `https://lett-100.pages.dev/` (`version.json` 기준 `v1.2.0` 배포 완료)

---

## 2. 인프라 및 개발 규칙 (엄수)
1. **Windows PowerShell 명령 규칙**
   - `npm.cmd` / `npx.cmd` 사용 (`&&` 대신 `; if ($?) { ... }` 사용)
   - 수정 후 반드시 `npm.cmd run build` 통과 확인 뒤 커밋·푸시 (`main` 푸시 시 Cloudflare Pages 자동 빌드 → `dist`)
   - `.env.local`은 `.gitignore` 처리됨 (절대 커밋 금지, `.env.example`만 커밋)
2. **Supabase (공용 프로젝트 + 전용 스키마 `lett_100` 완전 격리)**
   - URL: `https://yxkmtiutnjvesxpgifcs.supabase.co`
   - 전용 스키마: **`lett_100`** (`Exposed schemas` 등록 완료)
   - ⚠️ **절대 금지:** 동일 프로젝트의 `public`(pac-baby), `chef_pop`(스냅팝 90), `chef_drop` 스키마 수정·간섭 금지
   - 현재 테이블 (`supabase/schema.sql`):
     - `lett_100.player_progress`: `player_id`, `nickname`, `unlocked_slots`, `completed_phrases`, `today_date`, `today_rounds`, `total_score`, `best_score`, `first_visit_date`, `last_visit_date`, `visit_days`, `visit_count`, `total_games`, `total_play_sec`, `total_correct`, `total_mistakes`, `stage_level`, `updated_at`
     - `lett_100.game_records`: `id`, `player_id`, `nickname`, `stage_level`, `mode`, `score`, `elapsed_sec`, `mistakes`, `brain_age`, `title`, `unlocked_count`, `created_at`
     - `lett_100.visit_logs`: `id`, `player_id`, `nickname`, `visit_day`, `stage_level`, `unlocked_count`, `is_first_visit`, `referrer`, `user_agent`, `viewport`, `created_at`
   - 환경변수 미설정 시 `localStorage`(`lett100_state_v1`) 자동 폴백 지원
3. **Cloudflare Pages**
   - 프로젝트명: `lett-100` (`npm run build` / 출력 `dist`)
   - 환경변수 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Production & Preview) 등록 완료
   - `public/_headers`: `/`, `/index.html`, `/version.json` (`no-cache, no-store, must-revalidate`), `/assets/*` (`max-age=31536000, immutable`)

---

## 3. 현재 파일 구조
- `index.html`: 시작/게임/결과/100자 도감/공유 안내/종료 인사 6개 화면 + 환영/닉네임/종료 모달
- `css/style.css`: 한지 테마(`#F6F1E7`), 카톡 인앱 브라우저 터치 방어(`overscroll-behavior: contain`, `touch-action`), 큰 글씨 및 반응형 스타일
- `js/data.js`: 현재 25구절 100자(`PHRASES`), 오답 116자(`DISTRACTOR_POOL`), 랜덤 닉네임(`generateRandomNickname`), 단계 계산(`getStageInfo`), 호칭/두뇌 나이 계산
- `js/audio.js`: Web Audio API 자체 합성 효과음 (외부 음원 0개)
- `js/physics.js`: `BubbleStageEngine` (76~90px 방울 저속 부유 + 비겹침 반발 물리 + 매화 꽃잎/물방울 파티클), `ScreenFxEngine` (날아가는 인주 빛방울 + 결과 축하)
- `js/supabase.js`: `lett_100` 전용 Supabase 클라이언트 및 방문/기록/진행 동기화
- `js/app.js`: 게임 루프, 전체 화면(`requestFullscreen`), 연속 정답, 등불 힌트, 마지막 문제 2배 점수, 사용자 프로필/통계, 공유/종료

---

## 4. 다음 채팅에서 진행할 핵심 과제 (우선순위 순)

### 과제 1: 가독성 강화 (글씨 크기 & 굵기 개선)
- **사용자 피드백:** "전체 화면에서도 다른 브라우저 대비 글씨가 작고 가늘다."
- **개선 방향:**
  - `Noto Serif KR` 600/800 외에 본문·UI용 굵은 산세리프 웹폰트(`Noto Sans KR` 700/900 등) 또는 시스템 고딕 볼드(`font-weight: 700~900`) 적용으로 획이 가늘어 보이는 현상 해소
  - 시작 화면 인사 카드, 버튼, 게임 상단 바, 뜻풀이, 방울 안의 한자·한글 음 폰트 크기 및 대비를 한 단계 더 키우고 두껍게 조정

### 과제 2: 모든 화면 크기에서 스크롤 없이 한 화면 자동 피팅
- **사용자 피드백:** "화면에 따라서 전체 화면이 안 나와서 스크롤이 필요하다. 자동으로 한 화면에 피팅 되어야 한다."
- **개선 방향:**
  - 카톡 인앱 브라우저(상단 타이틀바 포함으로 세로 가용 높이가 줄어든 `360×620`, `390×660` 등) 및 다양한 모바일 해상도(`360×640` ~ `430×932`)에서 시작 화면·게임 화면·종료 화면이 **세로 스크롤 없이 `100dvh` 안에 100% 피팅**되도록 `clamp()`, `vh`/`dvh` 비율 간격, 컴팩트 미디어쿼리(`@media (max-height: 700px)`) 적용
  - Playwright로 다양한 뷰포트(`360×640`, `390×660`, `390×844`)에서 `scrollHeight <= clientHeight` 자동 검증

### 과제 3: 종료 과정 2단계 → 1단계(한 화면)로 단순화
- **사용자 피드백:** "종료 과정이 두 번의 화면을 거치는데 한 화면으로 끝낼 것."
- **개선 방향:**
  - 기존 `[종료하기]` 클릭 → `#modal-exit` 확인 모달 → `#screen-goodbye` 종료 화면(2단계) 제거
  - `[종료하기]` 버튼 클릭 시 즉시 기록 저장·동기화 후 **`#screen-goodbye` 한 화면에서 바로 종료 안내(`저장 완료 · 창을 닫아주세요`) + 실수 방지용 `[계속 즐기기 / 다시 열기]` 버튼** 제공으로 1단계 완료

### 과제 4: 천자문 + 사자성어 + 생활한자 대량 확장 설계 및 사전 검증 보고
- **사용자 피드백:** "대량 확장 건도 적절하게 설계해서 진행 전에 설계안 검증 결과 보여 줄 것."
- **주의:** **코드 구현 전에 먼저 설계안과 검증 결과(예상 용량, 청크 분리 방식, 도감 UI, Supabase `lett_100` 스키마 변경점)를 작성해 사용자에게 보여주고 승인받은 뒤 구현에 들어갈 것!**
- **설계 검토 항목:**
  1. 경량 문자열 기반 데이터 구조(`"天地玄黃|천지현황|뜻"` 등)로 용량 최소화
  2. 권/카테고리별(예: 천자문 1~5권 250구절 1,000자 + 생활 사자성어 100~150선 + 생활한자) 동적 `import()` 청크 분리로 초기 로딩 속도 유지
  3. 100자 도감 → 권별 탭/필터 UI 전환 및 렌더링 성능 확보
  4. Supabase `lett_100` 체크 제약(`unlocked_count between 0 and 100`, `stage_level between 1 and 6`) 확장 SQL 설계
