import { NextRequest, NextResponse } from 'next/server';
import { answerChatQuestion } from '@/lib/chat-engine';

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
    const answer = answerChatQuestion(safeMessage, pathname);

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
