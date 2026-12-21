import {
  FA_2027,
  FA_AS_OF,
  type FAContract,
  type FAPlayer,
  type LiveBuzzHeadline,
  type LivePlayerBuzz,
} from '@/lib/fa-market';
import type { TeamCode } from '@/lib/team-assets';

export interface RssNewsItem {
  title: string;
  link: string;
  pubDate: Date;
}

export interface LiveFAMarketPayload {
  asOf: string;
  lastCheckedAt: string;
  scannedHeadlines: number;
  liveDetectedNames: string[];
  players: FAPlayer[];
  /** 미계약 선수별 최근 14일 실시간 뉴스 팀 언급량 및 대표 헤드라인 */
  buzzByPlayer: Record<string, LivePlayerBuzz>;
}

const FA_WINDOW_START_MS = Date.parse('2026-11-16T00:00:00Z');

const TEAM_PATTERNS: ReadonlyArray<readonly [TeamCode, RegExp]> = [
  ['SAMSUNG', /삼성|라이온즈/],
  ['SSG', /SSG|랜더스/i],
  ['LG', /\bLG\b|트윈스/i],
  ['DOOSAN', /두산|베어스/],
  ['KT', /\bKT\b|위즈|케이티/i],
  ['KIA', /\bKIA\b|기아|타이거즈/i],
  ['LOTTE', /롯데|자이언츠/],
  ['NC', /\bNC\b|다이노스/i],
  ['HANWHA', /한화|이글스/],
  ['KIWOOM', /키움|히어로즈/],
];

/** 루머·협상 중·예측성 기사를 원천 차단하기 위한 배제 패턴 */
const RUMOR_RE =
  /예상|전망|루머|관심|러브콜|가능성|임박|유력|고민|검토|물망|거론|제시|예측|시나리오|협상|추진|요구|희망|목표|될까|할까|노린다|경쟁|\?/;

/** 공식 계약 확정 보도에 공통으로 등장하는 확정 키워드 */
const CONFIRM_RE =
  /계약|영입|잔류|재계약|사인|도장|오피셜|공식발표|공식\s*발표|확정|체결|합의|동행/;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

export function parseGoogleNewsRss(xml: string): RssNewsItem[] {
  const items: RssNewsItem[] = [];
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);

  for (const match of itemMatches) {
    const block = match[1];
    const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkM = block.match(/<link>([\s\S]*?)<\/link>/i);
    const pubDateM = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    if (!titleM || !linkM) continue;

    const pubDate = pubDateM ? new Date(pubDateM[1].trim()) : new Date(0);
    if (Number.isNaN(pubDate.getTime())) continue;

    items.push({
      title: decodeXmlEntities(titleM[1]),
      link: decodeXmlEntities(linkM[1]),
      pubDate,
    });
  }

  return items;
}

function splitHeadlineAndOutlet(fullTitle: string): { headline: string; outlet: string } {
  const idx = fullTitle.lastIndexOf(' - ');
  if (idx < 0) return { headline: fullTitle.trim(), outlet: 'unknown' };
  return {
    headline: fullTitle.slice(0, idx).trim(),
    outlet: fullTitle.slice(idx + 3).trim() || 'unknown',
  };
}

function parseMaxEok(headline: string): number | null {
  const m = headline.match(/(\d+(?:\.\d+)?)\s*억(?:\s*(\d+)\s*천만)?/);
  if (!m) return null;
  const base = Number(m[1]);
  if (!Number.isFinite(base) || base <= 0 || base > 1000) return null;
  const cheon = m[2] ? Number(m[2]) / 10 : 0;
  return Number((base + cheon).toFixed(1));
}

function formatKstDate(date: Date): string {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(kst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 다중 언론사 합의(Multi-Outlet Consensus) 기반으로 확정된 신규 FA 계약을 감지한다.
 *
 * 오탐 방지 4중 안전장치:
 * 1. FA 승인 공시일(2026-11-16) 이후 보도만 허용
 * 2. 헤드라인에 추측/협상/물음표 키워드(RUMOR_RE)가 없고 확정 키워드(CONFIRM_RE) 포함
 * 3. 타 선수 계약 숫자가 섞이지 않도록 헤드라인에 FA 승인 선수 이름이 정확히 1명만 등장
 * 4. 최소 2개 이상의 독립 언론사가 동일한 (행선지 구단 · 계약기간 · 총액)을 보도할 때만 확정
 */
export function detectConfirmedContractsFromRss(
  items: readonly RssNewsItem[],
  unsignedPlayers: readonly Pick<FAPlayer, 'name' | 'team'>[],
  allFANames: readonly string[],
  minOutlets = 2,
): Record<string, FAContract> {
  const detected: Record<string, FAContract> = {};

  for (const player of unsignedPlayers) {
    const votes = new Map<
      string,
      {
        team: TeamCode;
        years: string;
        maxEok: number;
        outlets: Set<string>;
        earliest: Date;
        sourceLink: string;
      }
    >();

    for (const item of items) {
      if (item.pubDate.getTime() < FA_WINDOW_START_MS) continue;

      const { headline, outlet } = splitHeadlineAndOutlet(item.title);
      if (!headline.includes(player.name)) continue;
      if (RUMOR_RE.test(headline)) continue;
      if (!CONFIRM_RE.test(headline)) continue;

      // 다른 FA 승인 선수 이름이 함께 등장하는 종합/비교 기사는 교차 오탐 방지를 위해 제외
      const mentionedOthers = allFANames.filter(
        (other) => other !== player.name && headline.includes(other),
      );
      if (mentionedOthers.length > 0) continue;

      const yearM = headline.match(/(\d+(?:\+\d+)?)\s*년/);
      if (!yearM) continue;
      const years = `${yearM[1]}년`;

      const maxEok = parseMaxEok(headline);
      if (maxEok === null) continue;

      const matchedTeams = TEAM_PATTERNS.filter(([, re]) => re.test(headline)).map(
        ([code]) => code,
      );

      let destTeam: TeamCode | null = null;
      const hasTransferCue = /이적|영입|행|품었다|잡았다|유니폼|떠나|떠난|이별/.test(headline);
      const hasRetentionCue = /잔류|재계약|동행/.test(headline);

      if (hasRetentionCue && !hasTransferCue) {
        destTeam = player.team;
      } else if (matchedTeams.length === 1) {
        destTeam = matchedTeams[0];
      } else if (matchedTeams.length >= 2) {
        // 원소속팀과 새 팀이 함께 언급된 이적 보도("삼성 떠나는 구자욱, SSG와 8년 308억")는 타 구단을 행선지로 선택
        destTeam = matchedTeams.find((c) => c !== player.team) ?? matchedTeams[0];
      }

      if (!destTeam) continue;

      const key = `${destTeam}|${years}|${maxEok}`;
      const existing = votes.get(key);
      if (!existing) {
        votes.set(key, {
          team: destTeam,
          years,
          maxEok,
          outlets: new Set([outlet]),
          earliest: item.pubDate,
          sourceLink: item.link,
        });
      } else {
        existing.outlets.add(outlet);
        if (item.pubDate < existing.earliest) {
          existing.earliest = item.pubDate;
          existing.sourceLink = item.link;
        }
      }
    }

    const best = [...votes.values()]
      .filter((v) => v.outlets.size >= minOutlets)
      .sort((a, b) => b.outlets.size - a.outlets.size)[0];

    if (best) {
      detected[player.name] = {
        team: best.team,
        years: best.years,
        maxEok: best.maxEok,
        announced: formatKstDate(best.earliest),
        source: best.sourceLink,
        liveDetected: true,
        confirmedOutlets: best.outlets.size,
      };
    }
  }

  return detected;
}

export function mergeLiveFAContracts(
  basePlayers: readonly FAPlayer[],
  liveContracts: Record<string, FAContract>,
): FAPlayer[] {
  return basePlayers.map((player) => {
    if (player.contract) return player;
    const live = liveContracts[player.name];
    return live ? { ...player, contract: live } : player;
  });
}

/**
 * 최근 14일 실시간 FA 보도 헤드라인에서 미계약 선수별 구단 연계 언급 횟수와 대표 기사 2건을 추출한다.
 * 타 FA 선수와 동시 언급된 기사는 교차 오염(예: 구자욱 SSG 이적 기사) 방지를 위해 제외한다.
 */
export function extractLiveBuzzFromRss(
  items: readonly RssNewsItem[],
  unsignedPlayers: readonly Pick<FAPlayer, 'name' | 'team'>[],
  allFANames: readonly string[],
  nowMs = Date.now(),
): Record<string, LivePlayerBuzz> {
  const cutoffMs = nowMs - 1000 * 60 * 60 * 24 * 14;
  const result: Record<string, LivePlayerBuzz> = {};

  for (const player of unsignedPlayers) {
    const teamMentions: Partial<Record<TeamCode, number>> = {};
    const seenOutlets = new Set<string>();
    const seenHeadlines = new Set<string>();
    const topHeadlines: LiveBuzzHeadline[] = [];
    let articleCount = 0;

    const matchedItems = items
      .filter((item) => item.pubDate.getTime() >= cutoffMs)
      .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());

    for (const item of matchedItems) {
      const { headline, outlet } = splitHeadlineAndOutlet(item.title);
      if (!headline.includes(player.name)) continue;

      const mentionedOthers = allFANames.filter(
        (other) => other !== player.name && headline.includes(other),
      );
      if (mentionedOthers.length > 0) continue;

      const dedupeKey = headline.slice(0, 32);
      if (seenHeadlines.has(dedupeKey)) continue;
      seenHeadlines.add(dedupeKey);

      articleCount += 1;
      for (const [code, re] of TEAM_PATTERNS) {
        if (re.test(headline)) {
          teamMentions[code] = (teamMentions[code] ?? 0) + 1;
        }
      }

      if (topHeadlines.length < 2 && !seenOutlets.has(outlet)) {
        seenOutlets.add(outlet);
        topHeadlines.push({
          title: headline,
          link: item.link,
          outlet,
          publishedDate: formatKstDate(item.pubDate),
        });
      }
    }

    if (articleCount > 0) {
      result[player.name] = {
        articleCount,
        teamMentions,
        topHeadlines,
      };
    }
  }

  return result;
}

const LIVE_CACHE_TTL_MS = 1000 * 60 * 10; // 10분
let cachedLive: { expiresAt: number; payload: LiveFAMarketPayload } | null = null;
let inflightLive: Promise<LiveFAMarketPayload> | null = null;
/** 한 번 2개 이상 언론사 합의로 감지된 계약은 이후 RSS 피드에서 밀려나도 사라지지 않도록 유지 */
const stickyConfirmedContracts: Record<string, FAContract> = {};

async function fetchRssQuery(query: string): Promise<RssNewsItem[]> {
  const q = encodeURIComponent(query);
  const url = `https://news.google.com/rss/search?q=${q}&hl=ko&gl=KR&ceid=KR:ko`;
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
      headers: { 'User-Agent': 'kbo-ai-brief/1.0 (personal hobby project)' },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseGoogleNewsRss(xml);
  } catch {
    return [];
  }
}

/**
 * 선수별 전용 계약 RSS 쿼리(when:90d).
 * 여러 선수를 한 번에 OR로 묶으면 방금 계약한 선수 기사가 피드를 도배해
 * 며칠 전 계약한 선수 기사를 밀어내는 현상이 발생하므로 선수 단위로 개별 조회한다.
 */
async function fetchPlayerContractRss(playerName: string): Promise<RssNewsItem[]> {
  return fetchRssQuery(`KBO FA ${playerName} 계약 억 when:90d`);
}

async function fetchBuzzBatch(playerNames: string[]): Promise<RssNewsItem[]> {
  if (playerNames.length === 0) return [];
  const namesQ = playerNames.join(' OR ');
  return fetchRssQuery(`FA (${namesQ}) when:14d`);
}

export async function fetchLiveFAMarket(forceRefresh = false): Promise<LiveFAMarketPayload> {
  if (!forceRefresh && cachedLive && cachedLive.expiresAt > Date.now()) {
    return cachedLive.payload;
  }
  if (!forceRefresh && inflightLive) {
    return inflightLive;
  }

  const run = (async (): Promise<LiveFAMarketPayload> => {
    const unsigned = FA_2027.filter((p) => !p.contract);
    const buzzBatches: string[][] = [];
    const buzzBatchSize = 2;
    for (let i = 0; i < unsigned.length; i += buzzBatchSize) {
      buzzBatches.push(unsigned.slice(i, i + buzzBatchSize).map((p) => p.name));
    }

    const [contractBatches, buzzResults] = await Promise.all([
      Promise.all(unsigned.map((p) => fetchPlayerContractRss(p.name))),
      Promise.all(buzzBatches.map(fetchBuzzBatch)),
    ]);

    const contractItems = contractBatches.flat();
    const buzzItems = [...buzzResults.flat(), ...contractItems];
    const allNames = FA_2027.map((p) => p.name);

    const newlyDetected = detectConfirmedContractsFromRss(contractItems, unsigned, allNames, 2);
    for (const [name, contract] of Object.entries(newlyDetected)) {
      stickyConfirmedContracts[name] = contract;
    }

    const combinedLiveContracts: Record<string, FAContract> = {
      ...stickyConfirmedContracts,
      ...newlyDetected,
    };
    const mergedPlayers = mergeLiveFAContracts(FA_2027, combinedLiveContracts);
    const liveDetectedNames = mergedPlayers
      .filter((p) => p.contract?.liveDetected)
      .map((p) => p.name);

    const stillUnsigned = mergedPlayers.filter((p) => !p.contract);
    const buzzByPlayer = extractLiveBuzzFromRss(buzzItems, stillUnsigned, allNames);

    const latestAnnounced = mergedPlayers
      .map((p) => p.contract?.announced)
      .filter((d): d is string => Boolean(d))
      .sort()
      .at(-1);

    const payload: LiveFAMarketPayload = {
      asOf: latestAnnounced && latestAnnounced > FA_AS_OF ? latestAnnounced : FA_AS_OF,
      lastCheckedAt: new Date().toISOString(),
      scannedHeadlines: contractItems.length + buzzResults.flat().length,
      liveDetectedNames,
      players: mergedPlayers,
      buzzByPlayer,
    };

    cachedLive = {
      expiresAt: Date.now() + LIVE_CACHE_TTL_MS,
      payload,
    };

    return payload;
  })();

  if (!forceRefresh) {
    inflightLive = run;
  }

  try {
    return await run;
  } finally {
    if (inflightLive === run) inflightLive = null;
  }
}
