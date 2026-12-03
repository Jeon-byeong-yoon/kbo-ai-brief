import { NextRequest, NextResponse } from 'next/server';
import { fetchLiveFAMarket } from '@/lib/fa-live';

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get('refresh') === '1';

  try {
    const data = await fetchLiveFAMarket(forceRefresh);
    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          'Cache-Control': forceRefresh
            ? 'no-store'
            : 'public, s-maxage=600, stale-while-revalidate=1800',
        },
      },
    );
  } catch (error) {
    console.error('[GET /api/fa/live] failed:', error);
    return NextResponse.json(
      { success: false, error: '실시간 FA 계약 현황을 확인하지 못했습니다.' },
      { status: 500 },
    );
  }
}
