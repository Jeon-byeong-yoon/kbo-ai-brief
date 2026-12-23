import { NextRequest, NextResponse } from 'next/server';
import { fetchLiveFAMarket } from '@/lib/fa-live';
import { fetchLiveForeignRosters, FOREIGN_AS_OF } from '@/lib/foreign-live';
import { buildSeason2027Preview } from '@/lib/season-2027-preview';

export const maxDuration = 20;

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const unsignedMode = sp.get('unsignedMode') === 'leave' ? 'leave' : 'retain';
  const forceRefresh = sp.get('refresh') === '1';
  const iterations = Math.min(50000, Math.max(2000, Number(sp.get('iterations')) || 20000));

  try {
    // 실시간 FA + 외국인 뉴스 감지를 병렬 실행하되 외부 RSS 지연이 나도 정적 확정 데이터로 즉시 계산
    const [liveFa, liveForeign] = await Promise.all([
      Promise.race([
        fetchLiveFAMarket(forceRefresh).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
      ]),
      Promise.race([
        fetchLiveForeignRosters(forceRefresh).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
      ]),
    ]);

    const latestAsOf = [FOREIGN_AS_OF, liveFa?.asOf, liveForeign?.asOf]
      .filter((d): d is string => Boolean(d))
      .sort()
      .pop() ?? FOREIGN_AS_OF;

    const data = buildSeason2027Preview({
      livePlayers: liveFa?.players,
      foreignRosters: liveForeign?.rosters,
      liveForeignMeta: liveForeign
        ? {
            lastCheckedAt: liveForeign.lastCheckedAt,
            scannedHeadlines: liveForeign.scannedHeadlines,
            liveDetectedCount: liveForeign.liveDetected.length,
          }
        : undefined,
      unsignedMode,
      iterations,
      asOf: latestAsOf,
    });

    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          'Cache-Control': forceRefresh
            ? 'no-store'
            : 'public, s-maxage=600, stale-while-revalidate=3600',
        },
      },
    );
  } catch (error) {
    console.error('[GET /api/predictions/2027] 오류:', error);
    return NextResponse.json(
      { success: false, error: '2027 시즌 순위 예측을 계산하지 못했습니다.' },
      { status: 500 },
    );
  }
}
