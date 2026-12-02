import { describe, expect, it } from 'vitest';
import {
  aggregateCareerTotals,
  buildActiveMilestoneCountdowns,
  buildAllTimeLeaderboards,
  isPre2007KboId,
  parseKboHitterTotalHtml,
  parseKboPitcherTotalHtml,
} from '@/lib/all-time-records';

describe('all-time-records', () => {
  it('aggregates multi-year career batting and pitching stats accurately including active status and 2017+ WAR', () => {
    const hitterSeasons = [
      {
        year: 2015,
        rows: [
          {
            playerId: 'p1',
            playerName: '최정',
            teamName: 'SK 와이번스',
            teamShortName: 'SK',
            hitterGameCount: 100,
            hitterAb: 350,
            hitterHit: 105,
            hitterHr: 20,
            hitterRbi: 70,
            hitterRun: 60,
            hitterSb: 5,
            hitterBb: 40,
            hitterWar: 4.5, // pre-2017 should be ignored
          },
        ],
      },
      {
        year: 2026,
        rows: [
          {
            playerId: 'p1',
            playerName: '최정',
            teamName: 'SSG 랜더스',
            teamShortName: 'SSG',
            hitterGameCount: 130,
            hitterAb: 450,
            hitterHit: 135,
            hitterHr: 32,
            hitterRbi: 100,
            hitterRun: 85,
            hitterSb: 3,
            hitterBb: 60,
            hitterWar: 5.2,
          },
        ],
      },
    ];

    const pitcherSeasons = [
      {
        year: 2025,
        rows: [
          {
            playerId: 'p2',
            playerName: '양현종',
            teamName: 'KIA 타이거즈',
            teamShortName: 'KIA',
            pitcherGameCount: 29,
            pitcherWin: 175,
            pitcherLose: 110,
            pitcherSave: 0,
            pitcherHold: 9,
            pitcherInning: '170 2/3',
            pitcherKk: 1850,
            pitcherEr: 65,
            pitcherWar: 3.8,
          },
        ],
      },
      {
        year: 2026,
        rows: [
          {
            playerId: 'p2',
            playerName: '양현종',
            teamName: 'KIA 타이거즈',
            teamShortName: 'KIA',
            pitcherGameCount: 28,
            pitcherWin: 14,
            pitcherLose: 6,
            pitcherSave: 0,
            pitcherHold: 0,
            pitcherInning: '165 1/3',
            pitcherKk: 130,
            pitcherEr: 55,
            pitcherWar: 4.1,
          },
        ],
      },
    ];

    const { hitters, pitchers } = aggregateCareerTotals(hitterSeasons, pitcherSeasons, 2026);
    expect(hitters).toHaveLength(1);
    expect(hitters[0].hits).toBe(240);
    expect(hitters[0].homeRuns).toBe(52);
    expect(hitters[0].war).toBe(5.2); // pre-2017 ignored
    expect(hitters[0].teamCode).toBe('SSG');
    expect(hitters[0].isActive).toBe(true);

    expect(pitchers).toHaveLength(1);
    expect(pitchers[0].wins).toBe(189);
    expect(pitchers[0].strikeouts).toBe(1980);
    expect(pitchers[0].outs).toBe(1008); // 336 IP exact
    expect(pitchers[0].war).toBe(7.9);
  });

  it('builds leaderboards and active milestone countdowns with next-season pace detection', () => {
    const { hitters, pitchers } = aggregateCareerTotals(
      [
        {
          year: 2025,
          rows: [
            {
              playerId: 'h1',
              playerName: '레전드타자',
              teamShortName: '삼성',
              hitterAb: 7000,
              hitterHit: 2310,
              hitterHr: 460,
              hitterRbi: 1410,
              hitterSb: 180,
              hitterWar: 45,
            },
            {
              playerId: 'h2',
              playerName: '은퇴타자',
              teamShortName: 'LG',
              hitterAb: 7200,
              hitterHit: 2450,
              hitterHr: 320,
              hitterRbi: 1200,
              hitterSb: 210,
              hitterWar: 40,
            },
          ],
        },
        {
          year: 2026,
          rows: [
            {
              playerId: 'h1',
              playerName: '레전드타자',
              teamShortName: '삼성',
              hitterAb: 500,
              hitterHit: 165,
              hitterHr: 28,
              hitterRbi: 85,
              hitterSb: 5,
              hitterWar: 5,
            },
          ],
        },
      ],
      [
        {
          year: 2025,
          rows: [
            {
              playerId: 'p1',
              playerName: '에이스투수',
              teamShortName: 'KIA',
              pitcherWin: 179,
              pitcherLose: 100,
              pitcherInning: '2200',
              pitcherKk: 1860,
              pitcherEr: 800,
              pitcherWar: 35,
            },
          ],
        },
        {
          year: 2026,
          rows: [
            {
              playerId: 'p1',
              playerName: '에이스투수',
              teamShortName: 'KIA',
              pitcherWin: 13,
              pitcherLose: 6,
              pitcherInning: '165',
              pitcherKk: 115,
              pitcherEr: 60,
              pitcherWar: 4,
            },
          ],
        },
      ],
      2026,
    );

    const boards = buildAllTimeLeaderboards(hitters, pitchers, 20);
    const hitsBoard = boards.find((b) => b.id === 'HITTER_HITS')!;
    expect(hitsBoard.leaders[0].name).toBe('레전드타자'); // 2475 > 2450
    expect(hitsBoard.leaders[1].name).toBe('은퇴타자');
    expect(hitsBoard.activeLeaders).toHaveLength(1);
    expect(hitsBoard.activeLeaders[0].name).toBe('레전드타자');

    const milestones = buildActiveMilestoneCountdowns(hitters, pitchers, 20);
    // 은퇴타자는 현역이 아니므로 마일스톤에 나오면 안 된다
    expect(milestones.some((m) => m.name === '은퇴타자')).toBe(false);

    const hits2500 = milestones.find((m) => m.playerId === 'h1' && m.metricKey === 'HITS');
    expect(hits2500).toBeDefined();
    expect(hits2500?.target).toBe(2500);
    expect(hits2500?.remaining).toBe(25);
    expect(hits2500?.likelyNextSeason).toBe(true);

    const wins200 = milestones.find((m) => m.playerId === 'p1' && m.metricKey === 'WINS');
    expect(wins200).toBeDefined();
    expect(wins200?.target).toBe(200);
    expect(wins200?.remaining).toBe(8);
    expect(wins200?.likelyNextSeason).toBe(true);
  });

  it('detects pre-2007 KBO IDs and parses KBO official Total.aspx HTML accurately', () => {
    expect(isPre2007KboId('72133')).toBe(true); // 박용택 (2002)
    expect(isPre2007KboId('95436')).toBe(true); // 이승엽 (1995)
    expect(isPre2007KboId('89770')).toBe(true); // 송진우 (1989)
    expect(isPre2007KboId('77637')).toBe(false); // 양현종 (2007)
    expect(isPre2007KboId('52605')).toBe(false); // 김도영 (2022)

    const hitterHtml = `
      <table>
        <thead>
          <tr><th>연도</th><th>팀명</th><th>AVG</th><th>G</th><th>PA</th><th>AB</th><th>R</th><th>H</th><th>2B</th><th>3B</th><th>HR</th><th>TB</th><th>RBI</th><th>SB</th><th>CS</th><th>BB</th></tr>
        </thead>
        <tbody>
          <tr><td colspan="2">통산</td><td>0.308</td><td>2237</td><td>9138</td><td>8139</td><td>1259</td><td>2504</td><td>441</td><td>44</td><td>213</td><td>3672</td><td>1192</td><td>313</td><td>90</td><td>793</td></tr>
          <tr><td>2002</td><td>LG</td><td>0.288</td><td>112</td><td>424</td><td>375</td><td>68</td><td>108</td><td>28</td><td>6</td><td>9</td><td>175</td><td>55</td><td>20</td><td>5</td><td>38</td></tr>
          <tr><td>2020</td><td>LG</td><td>0.300</td><td>97</td><td>236</td><td>217</td><td>22</td><td>65</td><td>15</td><td>0</td><td>2</td><td>86</td><td>35</td><td>2</td><td>0</td><td>15</td></tr>
        </tbody>
      </table>
    `;
    const parsedH = parseKboHitterTotalHtml(hitterHtml);
    expect(parsedH?.hits).toBe(2504);
    expect(parsedH?.homeRuns).toBe(213);
    expect(parsedH?.rbi).toBe(1192);
    expect(parsedH?.steals).toBe(313);
    expect(parsedH?.firstYear).toBe(2002);
    expect(parsedH?.lastYear).toBe(2020);

    const pitcherHtml = `
      <table>
        <thead>
          <tr><th>연도</th><th>팀명</th><th>ERA</th><th>G</th><th>CG</th><th>SHO</th><th>W</th><th>L</th><th>SV</th><th>HLD</th><th>WPCT</th><th>TBF</th><th>IP</th><th>H</th><th>HR</th><th>BB</th><th>HBP</th><th>SO</th><th>R</th><th>ER</th></tr>
        </thead>
        <tbody>
          <tr><td colspan="2">통산</td><td>3.02</td><td>269</td><td>27</td><td>8</td><td>126</td><td>73</td><td>1</td><td>0</td><td>0.633</td><td>6967</td><td>1701 1/3</td><td>1543</td><td>126</td><td>461</td><td>36</td><td>1610</td><td>631</td><td>571</td></tr>
          <tr><td>2006</td><td>한화</td><td>2.23</td><td>30</td><td>6</td><td>1</td><td>18</td><td>6</td><td>1</td><td>0</td><td>0.750</td><td>800</td><td>201 2/3</td><td>159</td><td>11</td><td>52</td><td>2</td><td>204</td><td>57</td><td>50</td></tr>
          <tr><td>2026</td><td>한화</td><td>3.88</td><td>25</td><td>0</td><td>0</td><td>9</td><td>6</td><td>0</td><td>0</td><td>0.600</td><td>560</td><td>134 2/3</td><td>136</td><td>10</td><td>20</td><td>6</td><td>115</td><td>68</td><td>58</td></tr>
        </tbody>
      </table>
    `;
    const parsedP = parseKboPitcherTotalHtml(pitcherHtml);
    expect(parsedP?.wins).toBe(126);
    expect(parsedP?.strikeouts).toBe(1610);
    expect(parsedP?.outs).toBe(1701 * 3 + 1);
    expect(parsedP?.firstYear).toBe(2006);
    expect(parsedP?.lastYear).toBe(2026);
  });
});
