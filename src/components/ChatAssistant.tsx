'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getContextualSuggestions } from '@/lib/chat-faq';
import type { ChatAnswer, ChatTone } from '@/lib/chat-engine';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  answer?: ChatAnswer;
}

function toneTextClass(tone?: ChatTone): string {
  switch (tone) {
    case 'accent':
      return 'text-accent';
    case 'win':
      return 'text-win';
    case 'lose':
      return 'text-lose';
    case 'amber':
      return 'text-amber-700 dark:text-amber-300';
    default:
      return 'text-fg';
  }
}

function toneBadgeClass(tone?: ChatTone): string {
  switch (tone) {
    case 'accent':
      return 'bg-accent-soft text-accent';
    case 'win':
      return 'bg-win-soft text-win';
    case 'lose':
      return 'bg-lose-soft text-lose';
    case 'amber':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
    default:
      return 'bg-surface2 text-fg2';
  }
}

export const ChatAssistant: React.FC = () => {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const [expandedMobile, setExpandedMobile] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const suggestions = useMemo(() => getContextualSuggestions(pathname), [pathname]);

  // URL ?chat=1 진입 시 자동으로 열기
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('chat') === '1') {
        setOpen(true);
      }
    } catch {
      // ignore
    }
  }, []);

  // ESC 키로 닫기
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // 새 메시지 도착 시 맨 아래로 스크롤
  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending, open]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, pathname }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'assistant',
            answer: json.data as ChatAnswer,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            answer: {
              intent: 'FALLBACK_HELP',
              categoryLabel: '안내',
              title: '응답을 불러오지 못했습니다',
              summary: json.error ?? '잠시 후 다시 시도해 주세요.',
              links: [],
              followUps: suggestions,
            },
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          answer: {
            intent: 'FALLBACK_HELP',
            categoryLabel: '네트워크 안내',
            title: '연결에 문제가 생겼습니다',
            summary: '잠시 후 다시 질문해 주세요.',
            links: [],
            followUps: suggestions,
          },
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <>
      {/* 진입 플로팅 버튼 (FAB): PC 우측 하단 / 모바일 5탭 바 위 */}
      {!open && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setTimeout(() => inputRef.current?.focus(), 120);
          }}
          aria-label="KBO 기록 도우미 챗봇 열기"
          className="fixed bottom-[calc(78px+env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-[13px] font-bold text-white shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98] lg:bottom-6 lg:right-6"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          <span>KBO 도우미</span>
        </button>
      )}

      {/* 모바일 전용 배경 딤드 오버레이 */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* 대화창: 모바일 바텀시트 / PC 우측 슬라이드 드로어 */}
      {open && (
        <section
          role="dialog"
          aria-label="KBO 기록 도우미 챗봇"
          className={`fixed inset-x-0 bottom-0 z-50 flex flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-2xl transition-[height] duration-200 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:h-[min(700px,calc(100vh-3rem))] lg:w-[416px] lg:rounded-card ${
            expandedMobile ? 'h-[94dvh]' : 'h-[78dvh]'
          }`}
        >
          {/* 모바일 상단 핸들 */}
          <div className="flex justify-center pt-2 lg:hidden">
            <button
              type="button"
              onClick={() => setExpandedMobile((v) => !v)}
              aria-label={expandedMobile ? '시트 축소' : '시트 전체 화면으로 확장'}
              className="h-1.5 w-11 rounded-full bg-line"
            />
          </div>

          {/* 헤더 */}
          <header className="flex items-center justify-between gap-2 border-b border-hair px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M5.5 7.5c2.2 2 2.2 7 0 9" />
                  <path d="M18.5 7.5c-2.2 2-2.2 7 0 9" />
                </svg>
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-[14px] font-bold tracking-[-0.02em] text-fg">
                    KBO 기록 도우미
                  </h2>
                  <span className="shrink-0 rounded-chip bg-win-soft px-1.5 py-0.5 text-[10px] font-bold text-win">
                    무료 · 실측
                  </span>
                </div>
                <p className="truncate text-[11px] text-fg3">
                  2008–2027 기록 · FA · 외인 3+1 · 앱 사용법
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setExpandedMobile((v) => !v)}
                className="rounded-chip px-2 py-1 text-[11px] font-semibold text-fg3 hover:bg-surface2 hover:text-fg lg:hidden"
              >
                {expandedMobile ? '축소' : '확장'}
              </button>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="rounded-chip px-2 py-1 text-[11px] font-semibold text-fg3 hover:bg-surface2 hover:text-fg"
                >
                  초기화
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="챗봇 닫기"
                className="flex h-7 w-7 items-center justify-center rounded-chip text-fg2 hover:bg-surface2 hover:text-fg"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </header>

          {/* 대화 영역 */}
          <div className="flex-1 space-y-3.5 overflow-y-auto bg-bg/60 px-3.5 py-3.5">
            {/* 초기 웰컴 카드 & 현재 페이지 맞춤 추천 질문 */}
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-control border border-line bg-surface p-3.5 shadow-card">
                  <p className="text-[11px] font-bold text-accent">무료 내장 데이터 엔진</p>
                  <p className="mt-1 text-[13px] font-bold text-fg">
                    궁금한 KBO 기록이나 앱 사용법을 물어보세요
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-fg2">
                    외부 AI 없이 앱에 담긴 실제 KBO 데이터만 찾아 답하기 때문에 기록을 지어내지 않고 바로
                    해당 화면 링크까지 열어드립니다.
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-fg3">
                    지금 화면에서 자주 묻는 질문
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuestion(q)}
                        className="rounded-chip border border-line bg-surface px-2.5 py-1.5 text-left text-[12px] font-medium text-fg transition-colors hover:border-accent hover:bg-accent-soft/40 hover:text-accent"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-control border border-hair bg-surface2/50 p-3">
                  <p className="text-[11px] font-semibold text-fg3">이런 것도 바로 물어볼 수 있어요</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      '이 앱 어떤 기능들이 있어?',
                      '두산 외국인 현황',
                      '구자욱 FA 계약 얼마야?',
                      '원태인 구종 알려줘',
                      '2026 오스틴 딘 성적',
                      'LG 역대 베스트10',
                    ].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuestion(q)}
                        className="rounded-chip bg-surface px-2 py-1 text-[11px] font-medium text-fg2 hover:text-accent"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 대화 메시지 리스트 */}
            {messages.map((msg, idx) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[12.5px] font-medium leading-snug text-white shadow-sm">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              const ans = msg.answer!;
              const isLatest = idx === messages.length - 1;

              return (
                <div key={msg.id} className="space-y-2">
                  <article className="rounded-control border border-line bg-surface p-3.5 shadow-card">
                    <span className="text-[10.5px] font-bold text-accent">{ans.categoryLabel}</span>
                    <h3 className="mt-0.5 text-[13.5px] font-bold tracking-[-0.02em] text-fg">
                      {ans.title}
                    </h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-fg2">{ans.summary}</p>

                    {/* 핵심 수치 KPI 스트립 */}
                    {ans.metrics && ans.metrics.length > 0 && (
                      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                        {ans.metrics.map((m, mi) => (
                          <div
                            key={`${msg.id}-m-${mi}`}
                            className="rounded-chip border border-hair bg-surface2/55 px-2.5 py-1.5"
                          >
                            <p className="text-[10px] text-fg3">{m.label}</p>
                            <p className={`tnum mt-0.5 text-[12.5px] font-bold ${toneTextClass(m.tone)}`}>
                              {m.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 구조화 행 테이블 */}
                    {ans.rows && ans.rows.length > 0 && (
                      <ul className="mt-2.5 divide-y divide-hair rounded-chip border border-hair bg-surface2/35 px-2.5">
                        {ans.rows.map((r, ri) => (
                          <li
                            key={`${msg.id}-r-${ri}`}
                            className="flex items-start justify-between gap-2 py-2 text-[11.5px]"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="font-bold text-fg">{r.label}</span>
                                {r.badge && (
                                  <span
                                    className={`rounded-chip px-1.5 py-0.5 text-[9.5px] font-bold ${toneBadgeClass(
                                      r.badgeTone,
                                    )}`}
                                  >
                                    {r.badge}
                                  </span>
                                )}
                              </div>
                              {r.sublabel && (
                                <p className="mt-0.5 text-[10.5px] leading-snug text-fg3">{r.sublabel}</p>
                              )}
                            </div>
                            <span className="tnum shrink-0 font-bold text-fg">{r.value}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {ans.footnote && (
                      <p className="mt-2 text-[10.5px] leading-snug text-fg3">{ans.footnote}</p>
                    )}

                    {/* Perplexity 스타일 원클릭 바로가기 출처 칩 */}
                    {ans.links.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-hair pt-2.5">
                        {ans.links.map((link) => (
                          <Link
                            key={`${msg.id}-${link.href}-${link.label}`}
                            href={link.href}
                            onClick={() => {
                              if (window.innerWidth < 1024) setOpen(false);
                            }}
                            className="rounded-chip bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent transition-opacity hover:opacity-80"
                          >
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </article>

                  {/* 최신 답변 아래 후속 추천 질문 칩 */}
                  {isLatest && ans.followUps.length > 0 && (
                    <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                      {ans.followUps.map((q) => (
                        <button
                          key={`${msg.id}-fu-${q}`}
                          type="button"
                          onClick={() => void sendQuestion(q)}
                          className="shrink-0 rounded-chip border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-fg2 transition-colors hover:border-accent hover:text-accent"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="inline-flex items-center gap-1.5 rounded-control border border-line bg-surface px-3 py-2 text-[11.5px] text-fg3">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                실측 기록을 조회하는 중...
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* 하단 입력 바 */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-hair bg-surface px-3 py-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] lg:pb-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={200}
              placeholder="선수·구단·FA·외인 3+1·사용법을 물어보세요"
              className="min-w-0 flex-1 rounded-control border border-line bg-surface2/60 px-3 py-2 text-[12.5px] text-fg placeholder:text-fg3 focus:border-accent focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="shrink-0 rounded-control bg-accent px-3.5 py-2 text-[12.5px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              전송
            </button>
          </form>
        </section>
      )}
    </>
  );
};
