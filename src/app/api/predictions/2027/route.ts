import { NextRequest, NextResponse } from 'next/server';
import { fetchLiveFAMarket } from '@/lib/fa-live';
import { buildSeason2027Preview } from '@/lib/season-2027-preview';

export const maxDuration = 20;

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const unsignedMode = sp.get('unsignedMode') === 'leave' ? 'leave' : 'retain';
  const iterations = Math.min(50000, Math.max(2000, Number(sp.get('iterations')) || 20000));

  try {
    // 실시간 FA 감지 결과를 병합하되 외부 RSS 지연이 나도 정적 확정 15건으로 즉시 계산
    const live = await Promise.race([
      fetchLiveFAMarket(false).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
    ]);

    const data = buildSeason2027Preview({
      livePlayers: live?.players,
      unsignedMode,
      iterations,
      asOf: live?.asOf,
    });

    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } },
    );
  } catch (error) {
    console.error('[GET /api/predictions/2027] 오류:', error);
    return NextResponse.json(
      { success: false, error: '2027 시즌 순위 예측을 계산하지 못했습니다.' },
      { status: 500 },
    );
  }
}
