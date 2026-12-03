import { NextResponse } from 'next/server';
import { fetchLeagueTrends } from '@/lib/league-trends';

export const maxDuration = 30;

export async function GET() {
  try {
    const data = await fetchLeagueTrends();
    if (!data) {
      return NextResponse.json(
        { success: false, error: '연도별 리그 트렌드 데이터를 불러오지 못했습니다.' },
        { status: 502 },
      );
    }
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    console.error('Error fetching league trends:', error);
    return NextResponse.json(
      { success: false, error: '연도별 리그 트렌드 집계 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}
