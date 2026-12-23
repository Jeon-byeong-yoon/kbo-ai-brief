import { NextRequest, NextResponse } from 'next/server';
import { answerChatQuestion } from '@/lib/chat-engine';
import { fetchLiveForeignRosters } from '@/lib/foreign-live';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { message?: unknown; pathname?: unknown };
    const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
    const pathname = typeof body?.pathname === 'string' ? body.pathname : '/';

    if (!rawMessage) {
      return NextResponse.json(
        { success: false, error: '질문 내용을 입력해 주세요.' },
        { status: 400 },
      );
    }

    const safeMessage = rawMessage.slice(0, 200);
    const needsLiveForeign = /외국인|외인|용병|아시아쿼터|아쿼|미정|주전|뎁스|라인업|로테이션|로스터/.test(
      safeMessage,
    );

    const liveForeign = needsLiveForeign
      ? await Promise.race([
          fetchLiveForeignRosters(false).catch(() => null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
        ])
      : null;

    const answer = answerChatQuestion(
      safeMessage,
      pathname,
      liveForeign ? { rosters: liveForeign.rosters, asOf: liveForeign.asOf } : undefined,
    );

    return NextResponse.json(
      { success: true, data: answer },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('[/api/chat] error:', error);
    return NextResponse.json(
      { success: false, error: '질문을 처리하는 중 오류가 발생했습니다.' },
      { status: 500 },
    );
  }
}
