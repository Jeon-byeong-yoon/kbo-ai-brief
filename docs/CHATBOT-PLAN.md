# KBO AI Brief 무료 내장 챗봇 설계 및 구현 계획 (`CHATBOT-PLAN.md`)

> **작성일**: 2026-12-22  
> **선택 방식**: **방안 B — 100% 영구 무료 앱 내장 엔진** (외부 LLM API 키 불필요 · 유지비 0원 · 할루시네이션 0%)  
> **지원 플랫폼**: PC 웹 (우측 슬라이드 드로어) + 모바일 앱 PWA (드래그/확장 바텀시트) 동시 지원

---

## 1. 목표 및 핵심 원칙

1. **평생 무료 · 무제한 · 설정 0단계**
   - OpenAI/Gemini 같은 유료·할당량 제한 외부 API를 호출하지 않는다.
   - Vercel 배포 환경에서 별도 API 키 등록 없이 즉시 동작하며, 월간 한도 초과나 차단 위험이 없다.
2. **거짓 기록(할루시네이션) 0% — 실제 앱 데이터만 응답**
   - 이미 앱 내부에 내장된 2008–2026 공식 스냅샷, 2027 스토브리그·외인 3+1, FA 시장, 역대 팀 WAR, 통산 랭킹·대기록, 투수 203명 공식 PTS 구종 데이터만 조회해 답한다.
   - 지원 범위를 벗어난 주관적 잡담·미보유 데이터 질문에는 추측해서 지어내지 않고, **정직하게 안내 + 클릭 한 번으로 물어볼 수 있는 추천 질문 칩**을 제공한다.
3. **빠른 응답 (`< 100ms`) & 원클릭 화면 이동**
   - 모든 조회가 내장 정적 스냅샷/도메인 모듈 기반으로 동작해 Vercel 서버에서도 외부 API 타임아웃 없이 즉시 응답한다.
   - 답변 하단에 관련 화면 바로가기 버튼(`/predictions`, `/teams/LG`, `/players/...`, `/fa`, `/records` 등)을 함께 제공한다.
4. **추후 하이브리드 LLM(방안 A) 확장 가능 구조**
   - `chat-engine.ts`가 구조화된 팩트 응답(`ChatAnswer`)을 반환하도록 분리해 두어, 추후 원할 경우 API 키 1개만 연결하면 자연어 요약 레이어만 덧붙일 수 있도록 설계한다.

---

## 2. 상용 레퍼런스 기반 UI/UX 설계

스포츠 데이터·답변 엔진 대표 레퍼런스(**StatMuse**, **Perplexity**, **ESPN / Toss 모바일 시트**) 패턴을 우리 앱 디자인 시스템(`src/app/globals.css` 시맨틱 토큰: `bg-surface`, `bg-surface2`, `border-line`, `text-accent`, `tnum`)에 맞춰 통합한다.

### 2.1 진입점 & 레이아웃 (반응형 단일 컴포넌트)

| 환경 | 진입 버튼 (FAB) | 대화창 형태 | 레이아웃 고려사항 |
| :--- | :--- | :--- | :--- |
| **PC 웹 (`>= 1024px`)** | 우측 하단 플로팅 알약 버튼 (`bottom-6 right-6`, `KBO 도우미` + 말풍선/스파크 아이콘) | **우측 슬라이드 드로어** (`w-[410px] h-[min(720px,calc(100vh-3rem))]`) | 보던 순위표·기록실을 가리지 않고 옆에 띄워 바로 비교 가능. `ESC` 키로 닫기 지원 |
| **모바일 앱 PWA (`< 1024px`)** | 하단 고정 5탭 바 위 우측 플로팅 버튼 (`bottom-[calc(76px+env(safe-area-inset-bottom))] right-4`) | **바텀시트** (기본 `78dvh`, 상단 버튼으로 `96dvh` 풀스크린 전환) | `env(safe-area-inset-bottom)` 적용으로 iOS 홈 바·키보드와 겹침 방지 |

### 2.2 화면 구성 요소 (StatMuse + Perplexity 스타일)

```text
┌──────────────────────────────────────────────┐
│ ● KBO 기록 도우미  [무료 · 실측 데이터]   [초기화][×] │
├──────────────────────────────────────────────┤
│  (Zero-State: 현재 페이지 맞춤 추천 질문 칩)      │
│  [2027 우승 1위 팀?] [외인 아직 미정 팀?]       │
│  [역대 팀 WAR 1위?]  [앱 설치 방법?]           │
├──────────────────────────────────────────────┤
│                        ┌──────────────────┐  │
│                        │ 두산 외국인 현황?  │  │
│                        └──────────────────┘  │
│  ┌────────────────────────────────────────┐  │
│  │ 🏷 2027 외인 3+1 · 2026-12-21 기준      │  │
│  │ 두산 베어스 외국인(3) + 아시아쿼터(1)    │  │
│  │ 현재 2/4명 확정, 2자리 미정입니다.       │  │
│  │                                        │  │
│  │ • 외국인 타자   아직 미정 (록클리어 조율) │  │
│  │ • 외국인 투수   호세 수아레즈 (100만$)   │  │
│  │ • 외국인 투수   아직 미정 (비벤스 조율)  │  │
│  │ • 아시아쿼터    타카다 타쿠로 (22만$)    │  │
│  │                                        │  │
│  │ [2027 프리뷰 보기 →] [두산 구단 상세 →]  │  │
│  └────────────────────────────────────────┘  │
│  후속 추천: [KT 외국인 현황] [2027 두산 예상 순위] │
├──────────────────────────────────────────────┤
│  [궁금한 선수·구단·FA·사용법을 입력하세요...] [전송] │
└──────────────────────────────────────────────┘
```

### 2.3 현재 페이지 문맥별 자동 추천 질문 (`usePathname` 연동)

| 현재 경로 | 자동 노출되는 추천 질문 칩 (4개) |
| :--- | :--- |
| `/` (홈) | `2027 우승 확률 1위 팀은?`, `외국인 아직 미정인 팀 모아줘`, `역대 팀 WAR 1위 누구야?`, `휴대폰 앱 어떻게 설치해?` |
| `/predictions` | `2027 우승 확률 Top 5`, `스토브리그 WAR 최대 상승·유출 팀`, `외국인 아직 미정인 팀 모아줘`, `2027 예상 순위 계산 방식` |
| `/fa` | `구자욱 FA 계약 얼마야?`, `아직 미계약 FA 누구 남았어?`, `역대 최고액 FA Top 5`, `원태인 계약 규모 알려줘` |
| `/teams/[code]` | `{현재팀} 2027 외국인 현황`, `{현재팀} 역대 베스트10`, `{현재팀} 역대 최고 팀 WAR`, `{현재팀} 2027 예상 순위` |
| `/records` | `역대 팀 WAR 1위 누구야?`, `최정 550홈런 몇 개 남았어?`, `2026 타자 WAR 1위`, `스탯티즈 WAR이랑 왜 달라?` |
| `/postseason` | `2026 한국시리즈 우승팀은?`, `2015–2026 우승팀 목록`, `2025 한국시리즈 결과`, `드림 매치는 어떻게 써?` |
| `/players/[id]` · `/compare` | `원태인 구종이랑 구속 알려줘`, `2026 오스틴 딘 성적`, `김도영 2024 성적`, `ERA+ · OPS+가 뭐야?` |

---

## 3. 지원 의도(Intent) 12종 및 실제 데이터 모듈 매핑

질문을 받으면 `src/lib/chat-engine.ts`가 텍스트 정규화 → 엔티티 추출(구단 10개 별칭 · 연도 `2008–2027` · 선수명 매칭) → 의도 우선순위 판별 순서로 처리하고, 아래 검증된 앱 내부 함수를 직접 호출한다.

| # | 의도 (`ChatIntent`) | 예시 질문 | 호출할 실제 내부 모듈 / 함수 | 응답 카드 구성 |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `APP_FAQ` | "역대 팀 WAR 어디서 봐?", "앱 설치 방법", "WAR 출처가 어디야?", "2027 계산 방식", "스탯티즈랑 왜 달라?" | `src/lib/chat-faq.ts` (내장 FAQ 10종 사전) | 핵심 설명 + 해당 페이지 바로가기 버튼 |
| 2 | `FOREIGN_ROSTER_2027` | "두산 외국인 현황", "외국인 아직 미정인 팀", "아시아쿼터 현황", "LG 외국인 투수 누구야?" | `FOREIGN_ROSTERS_2027`, `buildSeason2027Preview` (`src/lib/season-2027-preview.ts`) | 구단별 4슬롯 표(타자 1·투수 2·아시아쿼터 1) 또는 미정 5자리 요약 |
| 3 | `SEASON_2027_PREVIEW` | "2027 우승 확률 1위", "2027 예상 순위", "SSG 2027 예상", "스토브리그 최대 승자" | `buildSeason2027Preview` (`src/lib/season-2027-preview.ts`) | Top 5 / 특정 구단 예상 순위·26→27 WAR 변동·우승 확률·IN/OUT 요약 |
| 4 | `FA_MARKET` | "구자욱 계약 얼마야?", "원태인 얼마 받았어?", "미계약 FA 누구 남았어?", "2028 FA 후보" | `FA_2027`, `FA_2028_CANDIDATES` (`src/lib/fa-market.ts`) | 선수별 계약 기간·총액·등급·이적 여부 또는 미계약 7명 리스트 |
| 5 | `FA_HISTORY` | "역대 최고액 FA Top 5", "100억 클럽 몇 명?", "연평균 최고액 누구야?", "FA 누적 총액 1위" | `HISTORICAL_MEGA_CONTRACTS`, `CUMULATIVE_MONEY_LEADERS` (`src/lib/fa-history.ts`) | 역대 대형 계약 Top 5 표 + `/fa?tab=history` 링크 |
| 6 | `TEAM_WAR_RANKING` | "역대 팀 WAR 1위 누구야?", "LG 연도별 팀 WAR", "역대 최강 타선 WAR", "2018 두산 팀 WAR" | `buildTeamWarReport`, `buildAllTeamSeasonWars` (`src/lib/team-war.ts`) | 역대 100시즌 Top 5 또는 구단 최고 시즌·타자/투수 WAR 표 |
| 7 | `TEAM_BEST10` | "LG 역대 베스트10", "삼성 프랜차이즈 외야수", "KIA 역대 우승 몇 번?" | `getTeamHistorySnapshot` (`src/lib/snapshots.ts`) | 포지션별 베스트 10 요약 표 + 19년 타임라인 요약 |
| 8 | `PLAYER_PITCH_MIX` | "원태인 구종 알려줘", "곽빈 직구 구속", "류현진 구종 비율" | `getPitcherScoutingReport` (`src/lib/pitcher-repertoire.ts`) + `getSeasonSnapshot(2026)` | 투구 스타일·최고 평균 구속·구종별 구사율/구속 표 |
| 9 | `ALL_TIME_MILESTONE` | "최정 550홈런 몇 개 남았어?", "양현종 200승", "통산 홈런 1위", "통산 안타 Top 5" | `getAllTimeRecordsSnapshot` (`src/lib/snapshots.ts`) | 마일스톤 달성률·잔여 개수 또는 통산 Top 5 표 |
| 10 | `POSTSEASON_HISTORY` | "2026 한국시리즈 우승팀", "2024 포스트시즌 결과", "최근 10년 우승팀" | `POSTSEASON_BY_YEAR`, `getPostseasonYear` (`src/lib/postseason-2026.ts`) | 우승/준우승·시리즈 전적·핵심 헤드라인 + `/postseason?year=` 링크 |
| 11 | `TEAM_SEASON` | "2026 삼성 순위", "2025 LG 승패", "2026 정규시즌 순위표" | `getSeasonSnapshot(year)` (`src/lib/snapshots.ts`) | 해당 연도 구단 순위·승무패·승률·팀 타율/ERA 또는 Top 5 순위표 |
| 12 | `PLAYER_SEASON` | "2026 오스틴 성적", "김도영 2024 기록", "2026 타자 WAR 1위", "2026 홈런왕" | `getSeasonSnapshot(year)` (`src/lib/snapshots.ts`) + `searchIndex` (`src/lib/player-index.ts`) | 타자(WAR·타율·홈런·타점·OPS) / 투수(WAR·ERA·승·탈삼진·WHIP) 카드 + `/players/[id]` 링크 |
| 0 | `FALLBACK_HELP` | 지원 범위 밖 질문 또는 인식 불가 문장 | 정직한 안내 템플릿 | "이 질문은 아직 직접 답하기 어려워요" 안내 + 현재 페이지 추천 질문 칩 + 메뉴 링크 |

---

## 4. API 및 타입 인터페이스 설계

### 4.1 API 라우트: `POST /api/chat`

- **파일**: `src/app/api/chat/route.ts`
- **요청 Body**:
  ```ts
  export interface ChatRequest {
    message: string;
    pathname?: string; // 예: '/predictions', '/teams/LG'
  }
  ```
- **응답 Body**:
  ```ts
  export interface ChatMetric {
    label: string;
    value: string;
    tone?: 'default' | 'accent' | 'win' | 'lose' | 'amber';
  }

  export interface ChatTableRow {
    label: string;
    sublabel?: string;
    value: string;
    badge?: string;
    badgeTone?: 'default' | 'accent' | 'win' | 'lose' | 'amber';
  }

  export interface ChatLink {
    label: string;
    href: string;
  }

  export interface ChatAnswer {
    intent: ChatIntent;
    categoryLabel: string; // 예: "2027 외인 3+1", "앱 사용 안내"
    title: string;
    summary: string;
    metrics?: ChatMetric[];
    rows?: ChatTableRow[];
    footnote?: string;
    links: ChatLink[];
    followUps: string[];
  }
  ```
- **입력 검증 및 안전장치**:
  - 빈 문자열·200자 초과 입력 방어
  - 외부 네트워크 호출 없음 → Vercel 콜드스타트 포함 `< 150ms`, 평시 `< 30ms`
  - `Cache-Control: no-store` (대화형 응답)

---

## 5. 파일 구성 계획

| 경로 | 역할 | 신규 / 수정 |
| :--- | :--- | :---: |
| `docs/CHATBOT-PLAN.md` | 본 설계 및 구현 계획서 | 신규 |
| `src/lib/chat-faq.ts` | 앱 사용법 · 데이터 출처 · PWA 설치 · WAR 기준 등 FAQ 10종 사전 | 신규 |
| `src/lib/chat-engine.ts` | 질문 정규화, 구단·연도·선수 엔티티 파서, 12개 의도 라우터 및 응답 카드 생성기 | 신규 |
| `src/lib/chat-engine.test.ts` | 12개 의도 + 예외 입력 포함 18개 이상 단위 테스트 | 신규 |
| `src/app/api/chat/route.ts` | `POST /api/chat` API 엔드포인트 | 신규 |
| `src/components/ChatAssistant.tsx` | PC 우측 슬라이드 드로어 + 모바일 PWA 바텀시트 + 문맥별 추천 질문 칩 + StatMuse/Perplexity 스타일 카드 UI | 신규 |
| `src/app/layout.tsx` | `ChatAssistant` 전역 탑재 (웹 · 모바일 앱 전 화면 노출) | 수정 |

---

## 6. 구현 및 검증 단계 (Step-by-Step)

1. **Step 1 — 계획서 확정 & 시각적 프로토타입 선검토**
   - `docs/CHATBOT-PLAN.md` 검토 완료 후, 독립 HTML 프로토타입(`scratch/chatbot-prototype.html`)으로 PC 드로어와 모바일 바텀시트 시안을 먼저 크롬에서 확인한다.
2. **Step 2 — 내장 챗봇 엔진 구현 & 테스트**
   - `src/lib/chat-faq.ts`, `src/lib/chat-engine.ts`, `src/lib/chat-engine.test.ts` 작성
   - `npx tsc --noEmit && npm test -- --run` 통과 확인 (기존 124개 + 신규 18개+ 테스트 전부 통과)
3. **Step 3 — API 및 전역 UI 컴포넌트 구현**
   - `src/app/api/chat/route.ts` 및 `src/components/ChatAssistant.tsx` 작성, `src/app/layout.tsx` 연결
4. **Step 4 — 프로덕션 빌드 · 실화면(PC + 모바일) 크롬 검증**
   - `npm run build` 후 `http://localhost:3001`에서 데스크톱 드로어·모바일 바텀시트 열기/질문 전송/후속 칩 클릭/페이지 이동 링크까지 직접 검증
5. **Step 5 — 승인 후 커밋 · 푸시 · PR & (원할 시) README 반영**

---

## 7. 추후 업그레이드 포인트 (방안 A 확장 시)

현재 `answerChatQuestion(message, pathname): ChatAnswer` 인터페이스를 유지한 상태에서, 나중에 원하실 경우 `POST /api/chat` 내부에 아래 1단계만 추가하면 **하이브리드 LLM 챗봇(방안 A)**으로 무중단 전환할 수 있다.

- `process.env.GEMINI_API_KEY` 또는 `process.env.OPENAI_API_KEY`가 존재하면 `ChatAnswer`의 팩트 데이터를 컨텍스트로 전달해 `summary`만 자연어 대화체로 보강
- 키가 없거나 API 호출 실패·할당량 초과 시 기존 내장 `ChatAnswer`를 그대로 반환 (장애·과금 0원 보장)
