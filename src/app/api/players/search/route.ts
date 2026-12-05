import { NextRequest, NextResponse } from 'next/server';
import { fetchLivePlayerData } from '@/lib/player-data';
import { fetchPlayerIndex, searchIndex } from '@/lib/player-index';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  // scope=career 면 2007년 이후 모든 시즌에서 찾는다. 선수 비교가 은퇴 선수도
  // 골라야 하기 때문이다. 기본값은 이번 시즌만 보는 대시보드용이다.
  const career = request.nextUrl.searchParams.get('scope') === 'career';

  if (query.length < 1) {
    return NextResponse.json({ success: true, data: [] });
  }

  if (career) {
    try {
      const index = await fetchPlayerIndex();
      return NextResponse.json({
        success: true,
        data: searchIndex(index, query).map((p) => ({
          id: `${p.playerType.toLowerCase()}-${p.playerId}`,
          playerId: p.playerId,
          name: p.name,
          team: p.teamName,
          teamCode: p.teamCode,
          position: p.playerType === 'PITCHER' ? '투수' : '야수',
          playerType: p.playerType,
          seasonYear: p.lastYear,
          span: p.firstYear === p.lastYear ? `${p.firstYear}` : `${p.firstYear}~${p.lastYear}`,
          stats: [],
        })),
      });
    } catch (error) {
      console.error('Error searching career player index:', error);
      return NextResponse.json(
        { success: false, error: '선수 색인을 불러오지 못했습니다.' },
        { status: 502 },
      );
    }
  }

  try {
    const live = await fetchLivePlayerData();
    const activeMatches = live.searchPlayers
      .filter((player) => player.name.includes(query))
      .sort((a, b) => {
        if (a.name === query) return -1;
        if (b.name === query) return 1;
        return a.name.localeCompare(b.name, 'ko');
      });

    let data = activeMatches.slice(0, 8);
    if (data.length < 8) {
      const seenIds = new Set(data.map((p) => p.playerId));
      const careerIndex = await fetchPlayerIndex();
      const careerExtras = searchIndex(careerIndex, query, 12)
        .filter((p) => !seenIds.has(p.playerId))
        .map((p) => ({
          id: `${p.playerType.toLowerCase()}-${p.playerId}`,
          playerId: p.playerId,
          name: p.name,
          team: p.teamName,
          teamCode: p.teamCode,
          position: p.playerType === 'PITCHER' ? '투수' : '야수',
          playerType: p.playerType,
          seasonYear: p.lastYear,
          stats: [
            {
              label: '활동',
              value: p.firstYear === p.lastYear ? `${p.firstYear}` : `${p.firstYear}~${p.lastYear}`,
            },
          ],
        }));
      data = [...data, ...careerExtras].slice(0, 8);
    }

    return NextResponse.json({
      success: true,
      data,
      meta: {
        seasonYear: 2026,
        statsThrough: '2026-11-08',
        sourceUpdatedAt: live.sourceUpdatedAt,
        source: 'NAVER_SPORTS',
      },
    }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
  } catch (error) {
    console.error('Error searching live KBO players:', error);
    return NextResponse.json(
      { success: false, error: '실시간 선수 검색 데이터를 불러오지 못했습니다.' },
      { status: 502 }
    );
  }
}
