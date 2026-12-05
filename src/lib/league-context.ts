import { fetchNaverJson, REVALIDATE } from '@/lib/naver';
import { inningsToOuts } from '@/lib/player-career';
import { getSeasonSnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';

type Raw = Record<string, any>;

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** 그 시즌 리그 전체의 기준선. 시대 보정에 쓴다. */
export interface LeagueYear {
  year: number;
  era: number;
  obp: number;
  slg: number;
}

async function fetchPlayers(year: number, type: 'HITTER' | 'PITCHER', isCurrent: boolean) {
  const url = `https://api-gw.sports.naver.com/statistics/categories/kbo/seasons/${year}/players?playerType=${type}&pageSize=500`;
  const json = await fetchNaverJson(url, {
    revalidate: isCurrent ? REVALIDATE.daily : REVALIDATE.archived,
  });
  return (json?.result?.seasonPlayerStats ?? []) as Raw[];
}

/**
 * 연도별 리그 평균.
 *
 * 팀 기록 API 는 2007년에 빈 응답이라 쓸 수 없다. 선수 목록을 합치면 같은 값이
 * 나오고 2007년도 된다. 네이버가 주는 선수 목록이 전체 로스터를 다 담지는 않지만
 * (시즌별 상위권 위주) 리그 기준선으로는 충분하다.
 *
 * 출루율은 희생플라이가 없어 (안타 + 볼넷 + 사구) / (타수 + 볼넷 + 사구) 로 잡는다.
 */
function leagueYearFromSnapshot(year: number): LeagueYear | null {
  const snap = getSeasonSnapshot(year);
  if (!snap) return null;

  let weightedEra = 0;
  let totalOuts = 0;
  for (const p of snap.pitchers) {
    const outs = inningsToOuts(p.innings);
    if (outs <= 0) continue;
    weightedEra += p.era * outs;
    totalOuts += outs;
  }

  let weightedObp = 0;
  let weightedSlg = 0;
  let totalWeight = 0;
  for (const h of snap.hitters) {
    // 타석 가중 근사: 안타 / 타율 (타율 0이면 경기수)
    const w = h.avg > 0 && h.hits > 0 ? h.hits / h.avg : h.games;
    if (w <= 0) continue;
    weightedObp += h.obp * w;
    weightedSlg += h.slg * w;
    totalWeight += w;
  }

  return {
    year,
    era: totalOuts > 0 ? weightedEra / totalOuts : 0,
    obp: totalWeight > 0 ? weightedObp / totalWeight : 0,
    slg: totalWeight > 0 ? weightedSlg / totalWeight : 0,
  };
}

export async function fetchLeagueContext(
  fromYear: number,
  toYear: number,
): Promise<Map<number, LeagueYear>> {
  const thisYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = fromYear; y <= toYear; y += 1) years.push(y);

  const rows = await Promise.all(
    years.map(async (year) => {
      if (year <= SNAPSHOT_MAX_YEAR) {
        const snapRow = leagueYearFromSnapshot(year);
        if (snapRow && (snapRow.era > 0 || snapRow.obp > 0)) return snapRow;
      }

      const isCurrent = year >= thisYear;
      const [pitchers, hitters] = await Promise.all([
        fetchPlayers(year, 'PITCHER', isCurrent).catch(() => [] as Raw[]),
        fetchPlayers(year, 'HITTER', isCurrent).catch(() => [] as Raw[]),
      ]);

      let er = 0;
      let outs = 0;
      for (const p of pitchers) {
        er += num(p.pitcherEr);
        outs += inningsToOuts(p.pitcherInning);
      }

      let ab = 0;
      let hits = 0;
      let bb = 0;
      let hbp = 0;
      let doubles = 0;
      let triples = 0;
      let hr = 0;
      for (const h of hitters) {
        ab += num(h.hitterAb);
        hits += num(h.hitterHit);
        bb += num(h.hitterBb);
        hbp += num(h.hitterHp);
        doubles += num(h.hitterH2);
        triples += num(h.hitterH3);
        hr += num(h.hitterHr);
      }
      const onBase = ab + bb + hbp;
      const singles = hits - doubles - triples - hr;

      return {
        year,
        era: outs > 0 ? (er * 9) / (outs / 3) : 0,
        obp: onBase > 0 ? (hits + bb + hbp) / onBase : 0,
        slg: ab > 0 ? (singles + doubles * 2 + triples * 3 + hr * 4) / ab : 0,
      };
    }),
  );

  return new Map(rows.filter((r) => r.era > 0 || r.obp > 0).map((r) => [r.year, r]));
}
