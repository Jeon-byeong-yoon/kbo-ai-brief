import { NextResponse } from 'next/server';
import { buildHistoricalFAArchive } from '@/lib/fa-history';

export async function GET() {
  try {
    const data = buildHistoricalFAArchive();
    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        },
      },
    );
  } catch (error) {
    console.error('[GET /api/fa/history] failed:', error);
    return NextResponse.json(
      { success: false, error: '역대 FA 대형 계약 아카이브를 불러오지 못했습니다.' },
      { status: 500 },
    );
  }
}
