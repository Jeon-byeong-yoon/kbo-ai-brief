import { MODEL, winProbability } from '@/lib/prediction';
import { TEAM_ASSETS, TeamCode } from '@/lib/team-assets';
import { SeasonTeamRecord } from '@/types/season';

export type DreamSeriesFormat = 'KS_7' | 'PO_5' | 'WC_2';

export interface DreamTeamSnapshot {
  year: number;
  teamCode: TeamCode;
  teamName: string;
  shortName: string;
  rank: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  avg: number;
  ops: number;
  era: number;
  whip: number;
  homeRuns: number;
  runs: number;
  /** 피타고리안 + 실제 승률 + 리그 평균 회귀(MODEL.regression)를 결합한 정규화 전력 지수(0.20~0.80) */
  talent: number;
}

export interface DreamScoreOutcome {
  label: string;
  winnerSide: 'A' | 'B';
  winsA: number;
  winsB: number;
  gamesPlayed: number;
  probability: number;
}

export interface DreamMatchupResult {
  format: DreamSeriesFormat;
  formatLabel: string;
  homePatternDescription: string;
  teamA: DreamTeamSnapshot;
  teamB: DreamTeamSnapshot;
  /** 상위 시드(홈 어드밴티지 보유팀)로 배정된 쪽 */
  higherSeedSide: 'A' | 'B';
  singleGameNeutralProbA: number;
  singleGameHomeAProbA: number;
  singleGameAwayAProbA: number;
  seriesWinProbA: number;
  seriesWinProbB: number;
  expectedGames: number;
  outcomes: DreamScoreOutcome[];
  mostLikelyOutcome: DreamScoreOutcome;
}

export const DREAM_PRESETS: ReadonlyArray<{
  id: string;
  title: string;
  subtitle: string;
  yearA: number;
  teamA: TeamCode;
  yearB: number;
  teamB: TeamCode;
  format: DreamSeriesFormat;
}> = [
  {
    id: '2026-ss-vs-2024-kia',
    title: '2026 삼성 vs 2024 KIA',
    subtitle: '2026 한국시리즈 챔피언 삼성과 2024 통합 챔피언 KIA의 왕조 맞대결',
    yearA: 2026,
    teamA: 'SAMSUNG',
    yearB: 2024,
    teamB: 'KIA',
    format: 'KS_7',
  },
  {
    id: '2026-kt-vs-2026-ss',
    title: '2026 KT vs 2026 삼성 (KS 리매치)',
    subtitle: '2026 정규 1위 KT(90승)와 한국시리즈 우승팀 삼성(83승)의 7전 4선승 시뮬레이션',
    yearA: 2026,
    teamA: 'KT',
    yearB: 2026,
    teamB: 'SAMSUNG',
    format: 'KS_7',
  },
  {
    id: '2025-lg-vs-2022-ssg',
    title: '2025 LG vs 2022 SSG',
    subtitle: '2025 통합 우승 LG와 KBO 최초 와이어 투 와이어 통합 우승 2022 SSG',
    yearA: 2025,
    teamA: 'LG',
    yearB: 2022,
    teamB: 'SSG',
    format: 'KS_7',
  },
  {
    id: '2016-doosan-vs-2017-kia',
    title: '2016 두산 vs 2017 KIA',
    subtitle: '판타스틱4 93승 두산 왕조 vs 2017 통합 우승 타이거즈',
    yearA: 2016,
    teamA: 'DOOSAN',
    yearB: 2017,
    teamB: 'KIA',
    format: 'KS_7',
  },
  {
    id: '2020-nc-vs-2015-samsung',
    title: '2020 NC vs 2015 삼성',
    subtitle: '창단 첫 통합 우승 2020 NC와 정규시즌 88승 2015 삼성의 대결',
    yearA: 2020,
    teamA: 'NC',
    yearB: 2015,
    teamB: 'SAMSUNG',
    format: 'KS_7',
  },
];

/**
 * 시즌 팀 기록(`SeasonTeamRecord`)으로부터 log5 시뮬레이션용 정규화 전력(talent)을 산출한다.
 * 팀 기록에는 실점(runsAllowed)이 없으므로 팀 ERA 와 경기당 이닝(8.9이닝 근사) 및 WHIP 보정으로
 * 기대 실점을 복원하여 피타고리안 승률(지수 1.80)과 실제 승률을 결합한다.
 */
export function buildDreamTeamSnapshot(
  year: number,
  teamCode: TeamCode,
  row: SeasonTeamRecord,
): DreamTeamSnapshot {
  const games = Math.max(1, row.gamesPlayed || row.wins + row.losses + row.draws);
  const actualWinRate =
    row.wins + row.losses > 0 ? row.wins / (row.wins + row.losses) : row.winRate || 0.5;

  // 팀 평균자책점(ERA)과 실책(errors)으로부터 시즌 추정 실점을 복원해 피타고리안 승률 산출
  const estimatedRunsAllowed = Math.max(
    1,
    row.era * games * (8.85 / 9) + (row.errors || 0) * 0.35,
  );
  const runsScored = Math.max(1, row.runs || games * 4.8);
  const e = MODEL.pythagoreanExponent;
  const pythWinRate = runsScored ** e / (runsScored ** e + estimatedRunsAllowed ** e);

  // 피타고리안 승률(60%) + 실제 승률(40%) 결합 후 MODEL.regression(0.20)만큼 리그 평균(.500)으로 회귀
  const blended = pythWinRate * 0.6 + actualWinRate * 0.4;
  const talent = Math.min(0.8, Math.max(0.2, 0.5 + (blended - 0.5) * (1 - MODEL.regression)));

  return {
    year,
    teamCode,
    teamName: TEAM_ASSETS[teamCode].name,
    shortName: TEAM_ASSETS[teamCode].shortName,
    rank: row.rank,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    winRate: row.winRate,
    avg: row.avg,
    ops: row.ops,
    era: row.era,
    whip: row.whip,
    homeRuns: row.homeRuns,
    runs: row.runs,
    talent: Number(talent.toFixed(4)),
  };
}

/**
 * 두 구단 스냅샷과 시리즈 포맷(한국시리즈 7전 4선승 / 플레이오프 5전 3선승 / 와일드카드 2경기)을 받아
 * 동적 계획법(Exact DP Tree)으로 모든 최종 시리즈 스코어(4-0 ~ 0-4 등)의 정확한 확률(%)을 계산한다.
 * 난수 샘플링 오차가 전혀 없는 해석적(Analytical) 확률 계산이다.
 */
export function computeDreamSeriesMatchup(
  teamA: DreamTeamSnapshot,
  teamB: DreamTeamSnapshot,
  format: DreamSeriesFormat = 'KS_7',
  higherSeedOverride?: 'A' | 'B',
): DreamMatchupResult {
  // 상위 시드 판정: 직접 지정하지 않으면 정규시즌 순위가 높거나 승률이 높은 팀에게 홈 어드밴티지 부여
  const higherSeedSide: 'A' | 'B' =
    higherSeedOverride ??
    (teamA.rank !== teamB.rank
      ? teamA.rank < teamB.rank
        ? 'A'
        : 'B'
      : teamA.winRate >= teamB.winRate
        ? 'A'
        : 'B');

  const singleGameNeutralProbA =
    (teamA.talent - teamA.talent * teamB.talent) /
    (teamA.talent + teamB.talent - 2 * teamA.talent * teamB.talent);
  const singleGameHomeAProbA = winProbability(teamA.talent, teamB.talent, true);
  const singleGameAwayAProbA = winProbability(teamA.talent, teamB.talent, false);

  const probAForGame = (highSeedIsHome: boolean): number => {
    const aIsHome = higherSeedSide === 'A' ? highSeedIsHome : !highSeedIsHome;
    return aIsHome ? singleGameHomeAProbA : singleGameAwayAProbA;
  };

  if (format === 'WC_2') {
    // 와일드카드 결정전: 상위 시드가 1승 어드밴티지 + 전 경기 홈.
    // 상위 시드는 1차전 승리 시(1-0) 또는 1차전 패배 후 2차전 승리 시(1-1) 진출, 하위 시드는 1·2차전 연속 승리(2-0) 시 진출.
    const pHighG1 =
      higherSeedSide === 'A' ? singleGameHomeAProbA : 1 - singleGameAwayAProbA;
    const pLowG1 = 1 - pHighG1;
    const pHighG2 = pHighG1;
    const pLowG2 = 1 - pHighG2;

    const probHigh1_0 = pHighG1;
    const probHigh2_1 = pLowG1 * pHighG2;
    const probLow2_0 = pLowG1 * pLowG2;

    const outcomes: DreamScoreOutcome[] =
      higherSeedSide === 'A'
        ? [
            {
              label: `${teamA.shortName} 1차전 끝내기 (1승 어드밴티지 포함 2-0)`,
              winnerSide: 'A',
              winsA: 2,
              winsB: 0,
              gamesPlayed: 1,
              probability: Number((probHigh1_0 * 100).toFixed(2)),
            },
            {
              label: `${teamA.shortName} 2차전 진출 (어드밴티지 포함 2-1)`,
              winnerSide: 'A',
              winsA: 2,
              winsB: 1,
              gamesPlayed: 2,
              probability: Number((probHigh2_1 * 100).toFixed(2)),
            },
            {
              label: `${teamB.shortName} 2연승 업셋 진출 (2-1)`,
              winnerSide: 'B',
              winsA: 1,
              winsB: 2,
              gamesPlayed: 2,
              probability: Number((probLow2_0 * 100).toFixed(2)),
            },
          ]
        : [
            {
              label: `${teamA.shortName} 2연승 업셋 진출 (2-1)`,
              winnerSide: 'A',
              winsA: 2,
              winsB: 1,
              gamesPlayed: 2,
              probability: Number((probLow2_0 * 100).toFixed(2)),
            },
            {
              label: `${teamB.shortName} 1차전 끝내기 (1승 어드밴티지 포함 2-0)`,
              winnerSide: 'B',
              winsA: 0,
              winsB: 2,
              gamesPlayed: 1,
              probability: Number((probHigh1_0 * 100).toFixed(2)),
            },
            {
              label: `${teamB.shortName} 2차전 진출 (어드밴티지 포함 2-1)`,
              winnerSide: 'B',
              winsA: 1,
              winsB: 2,
              gamesPlayed: 2,
              probability: Number((probHigh2_1 * 100).toFixed(2)),
            },
          ];

    const seriesWinProbA = outcomes
      .filter((o) => o.winnerSide === 'A')
      .reduce((s, o) => s + o.probability, 0);
    const seriesWinProbB = Number((100 - seriesWinProbA).toFixed(2));
    const expectedGames = Number((1 * probHigh1_0 + 2 * (probHigh2_1 + probLow2_0)).toFixed(2));
    const mostLikelyOutcome = [...outcomes].sort((a, b) => b.probability - a.probability)[0];

    return {
      format,
      formatLabel: '와일드카드 결정전 (상위 시드 1승 어드밴티지 · 최대 2경기)',
      homePatternDescription: `전 경기 상위 시드(${higherSeedSide === 'A' ? teamA.shortName : teamB.shortName}) 홈 개최`,
      teamA,
      teamB,
      higherSeedSide,
      singleGameNeutralProbA: Number((singleGameNeutralProbA * 100).toFixed(1)),
      singleGameHomeAProbA: Number((singleGameHomeAProbA * 100).toFixed(1)),
      singleGameAwayAProbA: Number((singleGameAwayAProbA * 100).toFixed(1)),
      seriesWinProbA: Number(seriesWinProbA.toFixed(1)),
      seriesWinProbB: Number(seriesWinProbB.toFixed(1)),
      expectedGames,
      outcomes,
      mostLikelyOutcome,
    };
  }

  const isKs = format === 'KS_7';
  const winsNeeded = isKs ? 4 : 3;
  // KBO 공식 홈 배정 패턴 (true = 상위 시드 홈)
  const homePattern = isKs
    ? [true, true, false, false, false, true, true]
    : [true, true, false, false, true];

  // dp[wA][wB] = 현재 스코어 (wA, wB)에 도달할 확률
  let dp: number[][] = Array.from({ length: winsNeeded + 1 }, () =>
    new Array(winsNeeded + 1).fill(0),
  );
  dp[0][0] = 1;

  const terminalA = new Array(winsNeeded).fill(0); // terminalA[wB] = A가 winsNeeded : wB 로 우승할 확률
  const terminalB = new Array(winsNeeded).fill(0); // terminalB[wA] = B가 wA : winsNeeded 로 우승할 확률

  for (let gameIdx = 0; gameIdx < homePattern.length; gameIdx += 1) {
    const pA = probAForGame(homePattern[gameIdx]);
    const pB = 1 - pA;
    const nextDp: number[][] = Array.from({ length: winsNeeded + 1 }, () =>
      new Array(winsNeeded + 1).fill(0),
    );

    for (let wA = 0; wA < winsNeeded; wA += 1) {
      for (let wB = 0; wB < winsNeeded; wB += 1) {
        const cur = dp[wA][wB];
        if (cur === 0) continue;

        if (wA + 1 === winsNeeded) {
          terminalA[wB] += cur * pA;
        } else {
          nextDp[wA + 1][wB] += cur * pA;
        }

        if (wB + 1 === winsNeeded) {
          terminalB[wA] += cur * pB;
        } else {
          nextDp[wA][wB + 1] += cur * pB;
        }
      }
    }
    dp = nextDp;
  }

  const outcomes: DreamScoreOutcome[] = [];
  for (let wB = 0; wB < winsNeeded; wB += 1) {
    outcomes.push({
      label: `${teamA.shortName} ${winsNeeded}승 ${wB}패`,
      winnerSide: 'A',
      winsA: winsNeeded,
      winsB: wB,
      gamesPlayed: winsNeeded + wB,
      probability: Number((terminalA[wB] * 100).toFixed(2)),
    });
  }
  for (let wA = 0; wA < winsNeeded; wA += 1) {
    outcomes.push({
      label: `${teamB.shortName} ${winsNeeded}승 ${wA}패`,
      winnerSide: 'B',
      winsA: wA,
      winsB: winsNeeded,
      gamesPlayed: winsNeeded + wA,
      probability: Number((terminalB[wA] * 100).toFixed(2)),
    });
  }

  const rawProbA = terminalA.reduce((s, p) => s + p, 0) * 100;
  const seriesWinProbA = Number(rawProbA.toFixed(1));
  const seriesWinProbB = Number((100 - seriesWinProbA).toFixed(1));
  const expectedGames = Number(
    outcomes.reduce((s, o) => s + o.gamesPlayed * (o.probability / 100), 0).toFixed(2),
  );
  const mostLikelyOutcome = [...outcomes].sort((a, b) => b.probability - a.probability)[0];

  const highShort = higherSeedSide === 'A' ? teamA.shortName : teamB.shortName;
  const lowShort = higherSeedSide === 'A' ? teamB.shortName : teamA.shortName;

  return {
    format,
    formatLabel: isKs ? '한국시리즈 (7전 4선승제)' : '플레이오프 · 준플레이오프 (5전 3선승제)',
    homePatternDescription: isKs
      ? `1·2·6·7차전 ${highShort} 홈 / 3·4·5차전 ${lowShort} 홈 (2-3-2 방식)`
      : `1·2·5차전 ${highShort} 홈 / 3·4차전 ${lowShort} 홈 (2-2-1 방식)`,
    teamA,
    teamB,
    higherSeedSide,
    singleGameNeutralProbA: Number((singleGameNeutralProbA * 100).toFixed(1)),
    singleGameHomeAProbA: Number((singleGameHomeAProbA * 100).toFixed(1)),
    singleGameAwayAProbA: Number((singleGameAwayAProbA * 100).toFixed(1)),
    seriesWinProbA,
    seriesWinProbB,
    expectedGames,
    outcomes,
    mostLikelyOutcome,
  };
}
