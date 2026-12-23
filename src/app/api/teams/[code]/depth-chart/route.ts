import { NextRequest, NextResponse } from 'next/server';
import { buildTeamDepthChart2027 } from '@/lib/team-depth-chart';
import { fetchLiveForeignRosters } from '@/lib/foreign-live';
import { findTeam } from '@/lib/team-assets';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const asset = findTeam(code);
    if (!asset) {
      return NextResponse.json(
        { success: false, error: '알 수 없는 구단 코드입니다.' },
        { status: 404 },
      );
    }

    const liveForeign = await Promise.race([
      fetchLiveForeignRosters(false).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1800)),
    ]);

    const data = buildTeamDepthChart2027(
      asset.code,
      liveForeign?.rosters[asset.code],
      liveForeign?.asOf,
    );
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } },
    );
  } catch (error) {
    console.error('[/api/teams/[code]/depth-chart] error:', error);
    return NextResponse.json(
      { success: false, error: '2027 구단 뎁스 차트를 불러오지 못했습니다.' },
      { status: 500 },
    );
  }
}
