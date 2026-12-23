import { parseGoogleNewsRss, type RssNewsItem } from '@/lib/fa-live';
import {
  FOREIGN_ROSTERS_2027,
  type ForeignPlayerSlot2027,
  type ForeignSlotCategory,
} from '@/lib/season-2027-preview';
import { TEAM_ASSETS, TEAM_CODES, type TeamCode } from '@/lib/team-assets';

export const FOREIGN_AS_OF = '2026-12-23';

export interface LiveForeignSigning {
  teamCode: TeamCode;
  category: ForeignSlotCategory;
  name: string;
  contractText: string;
  announced: string;
  source: string;
  confirmedOutlets: number;
  headline: string;
}

export interface LiveForeignMarketPayload {
  asOf: string;
  lastCheckedAt: string;
  scannedHeadlines: number;
  liveDetected: LiveForeignSigning[];
  rosters: Record<TeamCode, ForeignPlayerSlot2027[]>;
}

const FOREIGN_WINDOW_START_MS = Date.parse('2026-12-01T00:00:00Z');

const TEAM_PATTERNS: Record<TeamCode, RegExp> = {
  SAMSUNG: /삼성|라이온즈/,
  SSG: /SSG|랜더스/i,
  LG: /\bLG\b|트윈스/i,
  DOOSAN: /두산|베어스/,
  KT: /\bKT\b|위즈|케이티/i,
  KIA: /\bKIA\b|기아|타이거즈/i,
  LOTTE: /롯데|자이언츠/,
  NC: /\bNC\b|다이노스/i,
  HANWHA: /한화|이글스/,
  KIWOOM: /키움|히어로즈/,
};

const TEAM_QUERY_NAME: Record<TeamCode, string> = {
  SAMSUNG: '삼성 라이온즈',
  SSG: 'SSG 랜더스',
  LG: 'LG 트윈스',
  DOOSAN: '두산 베어스',
  KT: 'KT 위즈',
  KIA: 'KIA 타이거즈',
  LOTTE: '롯데 자이언츠',
  NC: 'NC 다이노스',
  HANWHA: '한화 이글스',
  KIWOOM: '키움 히어로즈',
};

/** 루머·조율·메디컬·결별 기사 오탐 차단 패턴 */
const RUMOR_OR_EXIT_RE =
  /예상|전망|루머|관심|러브콜|가능성|임박|유력|고민|검토|물망|거론|제시|예측|시나리오|협상|추진|요구|희망|목표|될까|할까|노린다|경쟁|조율|메디컬|결별|보류|방출|이탈|포기|\?/;

/** 공식 계약 확정 키워드 */
const CONFIRM_RE =
  /계약|영입|재계약|사인|도장|오피셜|공식발표|공식\s*발표|확정|체결|합의|합류|완성|마무리/;

const PITCHER_CUE_RE = /투수|우완|좌완|선발|마운드|파이어볼러|에이스/;
const HITTER_CUE_RE = /타자|외야수|내야수|1루수|거포|중견수|포수|유격수|야수/;

/**
 * 구단별 아직 미정 슬롯에서 유력 후보로 거론된 선수 사전(정규화 풀네임 + 매칭 패턴).
 * 신규 후보가 등장해도 아래 일반 외국인 이름 추출기가 함께 잡아낸다.
 */
const KNOWN_PENDING_CANDIDATES: Partial<
  Record<
    TeamCode,
    Array<{
      category: ForeignSlotCategory;
      canonicalName: string;
      pattern: RegExp;
      nationality?: string;
    }>
  >
> = {
  DOOSAN: [
    {
      category: 'FOREIGN_PITCHER',
      canonicalName: '스펜서 비벤스',
      pattern: /스펜서\s*비벤스|비벤스/,
      nationality: '미국',
    },
    {
      category: 'FOREIGN_HITTER',
      canonicalName: '타일러 록클리어',
      pattern: /타일러\s*록클리어|록클리어/,
      nationality: '미국',
    },
  ],
};

/** 외국인 선수 이름이 아닌 일반 스포츠 명사 배제 목록 */
const NON_NAME_STOPWORDS = new Set([
  '외국인',
  '외인',
  '투수',
  '타자',
  '선발',
  '우완',
  '좌완',
  '외야수',
  '내야수',
  '포수',
  '중견수',
  '거포',
  '계약',
  '영입',
  '확정',
  '발표',
  '공식',
  '오피셜',
  '총액',
  '달러',
  '연봉',
  '계약금',
  '옵션',
  '시즌',
  '프로야구',
  '구단',
  '선수',
  '미국',
  '일본',
  '호주',
  '대만',
  '베네수엘라',
  '도미니카',
  '캐나다',
  '파나마',
  '메이저리그',
  '올스타',
  '출신',
  '국가대표',
  '아시아쿼터',
  '다이노스',
  '베어스',
  '이글스',
  '위즈',
  '트윈스',
  '라이온즈',
  '랜더스',
  '타이거즈',
  '자이언츠',
  '히어로즈',
  '두산',
  '한화',
  '삼성',
  '롯데',
  '키움',
  '기아',
  '케이티',
  '엔씨',
]);

function splitHeadlineAndOutlet(fullTitle: string): { headline: string; outlet: string } {
  const idx = fullTitle.lastIndexOf(' - ');
  if (idx < 0) return { headline: fullTitle.trim(), outlet: 'unknown' };
  return {
    headline: fullTitle.slice(0, idx).trim(),
    outlet: fullTitle.slice(idx + 3).trim() || 'unknown',
  };
}

function formatKstDate(date: Date): string {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(kst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDollarMan(headline: string): number | null {
  const m = headline.match(/(\d+(?:\.\d+)?)\s*만\s*달러/);
  if (!m) return null;
  const val = Number(m[1]);
  if (!Number.isFinite(val) || val < 10 || val > 350) return null;
  return Number(val.toFixed(1));
}

function stripKoreanParticle(token: string): string {
  return token.replace(/(와|과|을|를|이|가|은|는|의|에|도|로|으로)$/, '');
}

/**
 * 헤드라인에서 확정 계약된 외국인 선수 이름을 추출한다.
 * 1) 구단별 유력 후보 사전 우선 매칭
 * 2) '외국인 투수/타자 OOO 영입/계약' 패턴에서 2~6글자 한글 외래어 이름 추출
 */
function extractForeignPlayerName(
  headline: string,
  teamCode: TeamCode,
  category: ForeignSlotCategory,
  existingConfirmedNames: ReadonlySet<string>,
): string | null {
  const known = KNOWN_PENDING_CANDIDATES[teamCode] ?? [];
  for (const cand of known) {
    if (cand.category === category && cand.pattern.test(headline)) {
      return cand.canonicalName;
    }
  }

  // 패턴 A: "(새) 외국인/우완/좌완/선발/타자 등 연속 보직 수식어 뒤의 1~2어절 외래어 이름"
  const cuePatterns = [
    /(?:(?:새\s*)?(?:외국인|외인|우완|좌완|선발|투수|타자|외야수|중견수|내야수|1루수|거포)(?:\s+(?:투수|타자|선발|우완|좌완|외야수|중견수|내야수|1루수|거포))*)\s+([가-힣]{2,6}(?:\s+[가-힣]{2,6})?)/g,
    /([가-힣]{2,6}(?:\s+[가-힣]{2,6})?)(?:와|과|을|를)?\s+(?:총액\s*)?\d+(?:\.\d+)?\s*만\s*달러/g,
  ];

  for (const re of cuePatterns) {
    for (const m of headline.matchAll(re)) {
      const raw = m[1].trim();
      const parts = raw
        .split(/\s+/)
        .map(stripKoreanParticle)
        .filter((p) => p.length >= 2 && !NON_NAME_STOPWORDS.has(p));
      if (parts.length === 0) continue;
      const candidate = parts.join(' ');
      if (candidate.length < 2 || candidate.length > 10) continue;
      // 이미 해당 구단에 확정되어 있는 다른 외국인 선수 이름은 제외
      const alreadyOnTeam = [...existingConfirmedNames].some(
        (n) => n === candidate || n.includes(candidate) || candidate.includes(n),
      );
      if (alreadyOnTeam) continue;
      return candidate;
    }
  }

  return null;
}

/**
 * 다중 언론사 합의(Multi-Outlet Consensus) 기반으로 아직 미정인 2027 외국인 슬롯의
 * 공식 계약 확정을 RSS 헤드라인에서 자동 감지한다.
 *
 * 오탐 방지 4중 안전장치:
 * 1. 2026-12-01 이후 보도만 허용
 * 2. 루머·조율·메디컬·결별 키워드(RUMOR_OR_EXIT_RE) 배제 + 확정 키워드(CONFIRM_RE) 필수
 * 3. 구단명 + 포지션 단서(투수/타자) + 현실적 계약 금액(10~350만 달러) 동시 충족
 * 4. 최소 2개 이상 독립 언론사가 동일한 (구단 · 보직 · 선수 · 금액)을 보도할 때만 확정
 */
export function detectConfirmedForeignSigningsFromRss(
  items: readonly RssNewsItem[],
  baseRosters: Record<TeamCode, ForeignPlayerSlot2027[]>,
  minOutlets = 2,
): LiveForeignSigning[] {
  const detected: LiveForeignSigning[] = [];

  for (const teamCode of TEAM_CODES) {
    const roster = baseRosters[teamCode];
    const pendingCategories = new Set<ForeignSlotCategory>(
      roster.filter((s) => s.status === '아직 미정').map((s) => s.category),
    );
    if (pendingCategories.size === 0) continue;

    const existingConfirmedNames = new Set(
      roster.filter((s) => s.status !== '아직 미정').map((s) => s.name),
    );
    const teamRe = TEAM_PATTERNS[teamCode];

    for (const category of pendingCategories) {
      const roleRe = category === 'FOREIGN_HITTER' ? HITTER_CUE_RE : PITCHER_CUE_RE;
      const oppositeRe = category === 'FOREIGN_HITTER' ? /외국인\s*투수/ : /외국인\s*타자/;

      const votes = new Map<
        string,
        {
          name: string;
          dollarMan: number;
          outlets: Set<string>;
          latestDate: Date;
          sourceLink: string;
          headline: string;
        }
      >();

      for (const item of items) {
        if (item.pubDate.getTime() < FOREIGN_WINDOW_START_MS) continue;
        const { headline, outlet } = splitHeadlineAndOutlet(item.title);
        if (!teamRe.test(headline)) continue;
        if (RUMOR_OR_EXIT_RE.test(headline)) continue;
        if (!CONFIRM_RE.test(headline)) continue;
        if (oppositeRe.test(headline) && !roleRe.test(headline)) continue;

        // 유력 후보가 직접 언급되거나 역할 키워드가 있어야 함
        const knownForCat = (KNOWN_PENDING_CANDIDATES[teamCode] ?? []).filter(
          (k) => k.category === category,
        );
        const matchesKnown = knownForCat.some((k) => k.pattern.test(headline));
        if (!matchesKnown && !roleRe.test(headline)) continue;

        const dollarMan = parseDollarMan(headline);
        if (!dollarMan) continue;

        const playerName = extractForeignPlayerName(
          headline,
          teamCode,
          category,
          existingConfirmedNames,
        );
        if (!playerName) continue;

        // 성/마지막 토큰 기준으로 묶어 "스튜어트 페어차일드"와 "페어차일드"를 동일 후보로 합의 집계
        const lastToken = playerName.split(/\s+/).pop() ?? playerName;
        const key = `${lastToken}|${dollarMan}`;
        const bucket = votes.get(key) ?? {
          name: playerName,
          dollarMan,
          outlets: new Set<string>(),
          latestDate: item.pubDate,
          sourceLink: item.link,
          headline,
        };
        // 더 긴 풀네임 우선 채택
        if (playerName.length > bucket.name.length) {
          bucket.name = playerName;
        }
        bucket.outlets.add(outlet);
        if (item.pubDate > bucket.latestDate) {
          bucket.latestDate = item.pubDate;
          bucket.sourceLink = item.link;
          bucket.headline = headline;
        }
        votes.set(key, bucket);
      }

      const winner = [...votes.values()]
        .filter((v) => v.outlets.size >= minOutlets)
        .sort(
          (a, b) =>
            b.outlets.size - a.outlets.size || b.latestDate.getTime() - a.latestDate.getTime(),
        )[0];

      if (winner) {
        detected.push({
          teamCode,
          category,
          name: winner.name,
          contractText: `총액 ${winner.dollarMan}만 달러`,
          announced: formatKstDate(winner.latestDate),
          source: winner.sourceLink,
          confirmedOutlets: winner.outlets.size,
          headline: winner.headline,
        });
      }
    }
  }

  return detected;
}

/** 감지된 실시간 외국인 계약을 기본 로스터 사본에 병합한다. */
export function applyLiveForeignSignings(
  baseRosters: Record<TeamCode, ForeignPlayerSlot2027[]>,
  signings: readonly LiveForeignSigning[],
): Record<TeamCode, ForeignPlayerSlot2027[]> {
  const merged = {} as Record<TeamCode, ForeignPlayerSlot2027[]>;
  for (const code of TEAM_CODES) {
    merged[code] = baseRosters[code].map((slot) => ({ ...slot }));
  }

  for (const s of signings) {
    const slots = merged[s.teamCode];
    const targetIdx = slots.findIndex(
      (slot) => slot.status === '아직 미정' && slot.category === s.category,
    );
    if (targetIdx < 0) continue;

    const known = (KNOWN_PENDING_CANDIDATES[s.teamCode] ?? []).find(
      (k) => k.canonicalName === s.name,
    );
    slots[targetIdx] = {
      ...slots[targetIdx],
      name: s.name,
      status: '신규 영입',
      nationality: known?.nationality ?? slots[targetIdx].nationality,
      contractText: s.contractText,
      note: `실시간 뉴스 자동 감지 (${s.confirmedOutlets}개 언론사 확인 · ${s.announced})`,
      liveDetected: true,
      confirmedOutlets: s.confirmedOutlets,
      sourceUrl: s.source,
    };
  }

  return merged;
}

const CACHE_TTL_MS = 10 * 60 * 1000; // 10분 캐시
let cachedPayload: { expiresAt: number; payload: LiveForeignMarketPayload } | null = null;
/**
 * Sticky 캐시: 한 번 다중 언론사 합의로 확정 감지된 외국인 계약은
 * 이후 RSS 롤링으로 기사가 밀려도 절대 '아직 미정'으로 되돌아가지 않도록 보존한다.
 */
const stickyConfirmedForeign = new Map<string, LiveForeignSigning>();

async function fetchGoogleNewsByQuery(query: string): Promise<RssNewsItem[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'kbo-ai-brief/1.0 (personal hobby project)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
      next: { revalidate: 600 },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseGoogleNewsRss(xml);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 아직 미정 외국인 슬롯이 남아있는 구단들만 대상으로 Google News RSS를 병렬 스캔하고,
 * 2개 이상 독립 언론사가 확정 보도한 신규 외국인 계약을 자동 병합해 반환한다.
 */
export async function fetchLiveForeignRosters(
  forceRefresh = false,
): Promise<LiveForeignMarketPayload> {
  if (!forceRefresh && cachedPayload && cachedPayload.expiresAt > Date.now()) {
    return cachedPayload.payload;
  }

  const teamsWithPending = TEAM_CODES.filter((code) =>
    FOREIGN_ROSTERS_2027[code].some((s) => s.status === '아직 미정'),
  );

  // 모든 구단이 4/4 완료되면 외부 RSS 호출 없이 즉시 반환
  if (teamsWithPending.length === 0) {
    const payload: LiveForeignMarketPayload = {
      asOf: FOREIGN_AS_OF,
      lastCheckedAt: new Date().toISOString(),
      scannedHeadlines: 0,
      liveDetected: [],
      rosters: applyLiveForeignSignings(FOREIGN_ROSTERS_2027, []),
    };
    cachedPayload = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
    return payload;
  }

  const queries = teamsWithPending.map(
    (code) => `${TEAM_QUERY_NAME[code]} 외국인 계약 OR 영입 달러 when:45d`,
  );

  const settled = await Promise.allSettled(queries.map((q) => fetchGoogleNewsByQuery(q)));
  const allItems: RssNewsItem[] = [];
  const seen = new Set<string>();
  for (const r of settled) {
    if (r.status !== 'fulfilled') continue;
    for (const item of r.value) {
      if (seen.has(item.title)) continue;
      seen.add(item.title);
      allItems.push(item);
    }
  }

  const freshDetected = detectConfirmedForeignSigningsFromRss(allItems, FOREIGN_ROSTERS_2027, 2);
  for (const s of freshDetected) {
    stickyConfirmedForeign.set(`${s.teamCode}:${s.category}`, s);
  }

  const allConfirmed = [...stickyConfirmedForeign.values()];
  const mergedRosters = applyLiveForeignSignings(FOREIGN_ROSTERS_2027, allConfirmed);

  const payload: LiveForeignMarketPayload = {
    asOf:
      allConfirmed.length > 0
        ? allConfirmed.map((s) => s.announced).sort().pop() ?? FOREIGN_AS_OF
        : FOREIGN_AS_OF,
    lastCheckedAt: new Date().toISOString(),
    scannedHeadlines: allItems.length,
    liveDetected: allConfirmed,
    rosters: mergedRosters,
  };

  cachedPayload = { expiresAt: Date.now() + CACHE_TTL_MS, payload };
  return payload;
}

export function getTeamDisplayName(code: TeamCode): string {
  return TEAM_ASSETS[code].shortName;
}
