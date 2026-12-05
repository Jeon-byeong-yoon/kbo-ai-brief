import { NextResponse } from 'next/server';
import { fetchTeamPage } from '@/lib/team-page';
import { findTeam } from '@/lib/team-assets';
import { SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const team = findTeam(code);
  if (!team) {
    return NextResponse.json({ success: false, error: '없는 구단입니다.' }, { status: 404 });
  }

  const yearParam = Number(new URL(request.url).searchParams.get('year'));
  const year = Number.isInteger(yearParam) && yearParam >= 2008 ? yearParam : new Date().getFullYear();

  try {
    const data = await fetchTeamPage(team.code, year);
    if (!data) {
      return NextResponse.json(
        { success: false, error: '이 시즌 구단 기록을 찾지 못했습니다.' },
        { status: 404 },
      );
    }
    const cacheControl =
      year <= SNAPSHOT_MAX_YEAR
        ? 'public, s-maxage=86400, stale-while-revalidate=604800'
        : 'public, s-maxage=600, stale-while-revalidate=3600';
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': cacheControl } },
    );
  } catch (error) {
    console.error(`[GET /api/teams/${code}] 오류:`, error);
    return NextResponse.json(
      { success: false, error: '구단 기록을 불러오지 못했습니다.' },
      { status: 500 },
    );
  }
}
