import { NextRequest, NextResponse } from 'next/server';
import { findTeam } from '@/lib/team-assets';
import { fetchTeamFranchiseHistory } from '@/lib/team-history';

export const maxDuration = 30;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const team = findTeam(code);
  if (!team) {
    return NextResponse.json(
      { success: false, error: '알 수 없는 구단 코드입니다.' },
      { status: 400 },
    );
  }

  try {
    const data = await fetchTeamFranchiseHistory(team.code);
    if (!data) {
      return NextResponse.json(
        { success: false, error: '구단 역대 기록을 불러오지 못했습니다.' },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    console.error(`Error fetching team franchise history for ${code}:`, error);
    return NextResponse.json(
      { success: false, error: '구단 역대 기록 집계 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}
