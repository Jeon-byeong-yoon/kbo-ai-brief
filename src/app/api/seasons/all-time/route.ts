import { NextResponse } from 'next/server';
import { fetchAllTimeRecords } from '@/lib/all-time-records';

export async function GET() {
  try {
    const data = await fetchAllTimeRecords();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('[GET /api/seasons/all-time] failed:', error);
    return NextResponse.json(
      { success: false, error: 'KBO 통산 랭킹 및 대기록 데이터를 불러오지 못했습니다.' },
      { status: 500 },
    );
  }
}
