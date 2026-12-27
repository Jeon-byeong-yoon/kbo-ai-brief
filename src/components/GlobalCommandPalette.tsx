'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  buildSeedPlayers,
  buildStaticCommandCatalog,
  filterGlobalCommands,
  GlobalCommandItem,
  SearchablePlayerOption,
} from '@/lib/command-palette';
import { CloseIcon, SearchIcon } from '@/components/ui/Icons';
import { TeamBadge } from '@/components/ui/TeamBadge';

export const GlobalCommandPalette: React.FC = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [extraPlayers, setExtraPlayers] = useState<SearchablePlayerOption[]>([]);
  const [isSearchingApi, setIsSearchingApi] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const catalog = useMemo(() => buildStaticCommandCatalog(new Date().getFullYear()), []);
  const seedPlayers = useMemo(() => buildSeedPlayers(), []);

  // 전역 단축키 (Cmd+K / Ctrl+K / ESC) 및 URL ?cmdk=1 지원
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('cmdk') === '1') {
      setOpen(true);
      const qParam = params.get('q');
      if (qParam) setQuery(qParam);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    } else {
      setQuery('');
      setExtraPlayers([]);
    }
  }, [open]);

  // 검색어가 1글자 이상일 때 실시간 선수 검색 API(/api/players/search)와 병합하여 시드에 없는 선수도 검색
  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 1) {
      setExtraPlayers([]);
      setIsSearchingApi(false);
      return;
    }

    let alive = true;
    setIsSearchingApi(true);
    const timer = setTimeout(() => {
      fetch(`/api/players/search?q=${encodeURIComponent(q)}`)
        .then((res) => res.json())
        .then((json) => {
          if (!alive) return;
          if (json.success && Array.isArray(json.data)) {
            const fetched: SearchablePlayerOption[] = json.data.map((p: any) => ({
              playerId: String(p.playerId),
              name: String(p.name),
              team: String(p.team),
              teamCode: String(p.teamCode),
              position: String(p.position || (p.playerType === 'PITCHER' ? '투수' : '야수')),
              summary: Array.isArray(p.stats)
                ? p.stats
                    .slice(0, 4)
                    .map((s: any) => `${s.label} ${s.value}`)
                    .join(' · ')
                : undefined,
            }));
            setExtraPlayers(fetched);
          }
        })
        .catch(() => {
          // fallback to seed players
        })
        .finally(() => {
          if (alive) setIsSearchingApi(false);
        });
    }, 120);

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [open, query]);

  const mergedPlayers = useMemo(() => {
    const map = new Map<string, SearchablePlayerOption>();
    for (const p of seedPlayers) map.set(p.playerId, p);
    for (const p of extraPlayers) {
      if (!map.has(p.playerId)) map.set(p.playerId, p);
    }
    return [...map.values()];
  }, [seedPlayers, extraPlayers]);

  const results = useMemo(
    () => filterGlobalCommands(query, catalog, mergedPlayers, 18),
    [query, catalog, mergedPlayers],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (item: GlobalCommandItem) => {
    setOpen(false);
    router.push(item.href);
  };

  const handleListKeyDown = (e: React.KeyboardEvent) => {
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = results[activeIndex] ?? results[0];
      if (target) handleSelect(target);
    }
  };

  return (
    <>
      {/* 헤더 트리거 버튼 */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="통합 검색 팔레트 열기 (Cmd+K)"
        className="flex h-[34px] w-[34px] items-center justify-center gap-2 rounded-control border border-white/20 bg-white/10 text-xs text-white/85 transition-colors hover:border-white/35 hover:bg-white/15 hover:text-white sm:w-auto sm:px-2.5"
      >
        <SearchIcon size={14} className="text-white/75" />
        <span className="hidden sm:inline">선수·구단·시즌 검색</span>
        <kbd className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-white/90 sm:inline-block">
          ⌘K
        </kbd>
      </button>

      {/* 모달 오버레이 */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[10vh] backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="KBO 통합 검색 팔레트"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[640px] overflow-hidden rounded-card border border-line bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleListKeyDown}
          >
            {/* 검색 입력바 */}
            <div className="flex items-center gap-3 border-b border-hair px-4 py-3.5">
              <SearchIcon size={17} className="shrink-0 text-accent" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="선수(김도영, 곽빈, 오스틴), 구단(삼성, KT), 연도(2015 포스트시즌, 2026 골든글러브) 검색..."
                className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-fg placeholder:text-fg3 focus:outline-none"
              />
              {isSearchingApi && (
                <span className="text-[11px] font-medium text-fg3">검색 중...</span>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="검색 닫기"
                className="flex h-7 w-7 items-center justify-center rounded-chip text-fg3 hover:bg-surface2 hover:text-fg"
              >
                <CloseIcon size={15} />
              </button>
            </div>

            {/* 빠른 필터 태그 */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-hair bg-surface2/35 px-4 py-2 text-[11px]">
              <span className="font-semibold text-fg3">빠른 검색:</span>
              {['김도영', '곽빈', '오스틴', '구자욱', '삼성', '2026 골든글러브', '2015 포스트시즌', 'FA'].map(
                (kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => setQuery(kw)}
                    className="rounded-chip border border-line bg-surface px-2 py-0.5 font-medium text-fg2 transition-colors hover:border-accent/40 hover:text-accent"
                  >
                    {kw}
                  </button>
                ),
              )}
            </div>

            {/* 검색 결과 리스트 */}
            <div className="custom-scrollbar max-h-[390px] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-[13px] font-semibold text-fg2">
                    &ldquo;{query}&rdquo;에 해당하는 선수·구단·시즌을 찾지 못했습니다.
                  </p>
                  <p className="mt-1 text-xs text-fg3">
                    선수 이름(예: 양현종, 박성한), 구단명(예: LG, 한화), 또는 시즌 연도(2008~2026)로 검색해 보세요.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {results.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(item)}
                        className={`flex w-full items-center justify-between gap-3 rounded-control px-3 py-2.5 text-left transition-colors ${
                          isActive
                            ? 'bg-accent-soft/65 text-fg'
                            : 'hover:bg-surface2/70 text-fg2'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {item.teamCode ? (
                            <TeamBadge
                              team={item.teamCode}
                              fallbackLabel={item.badgeText || 'KBO'}
                              size={28}
                              radius={8}
                            />
                          ) : (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-surface2 text-[11px] font-bold text-accent">
                              KBO
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-[13.5px] font-bold text-fg">
                                {item.title}
                              </span>
                              <span className="shrink-0 rounded-chip bg-surface px-2 py-0.5 text-[10px] font-semibold text-fg3">
                                {item.categoryLabel}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[11.5px] text-fg3">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {item.badgeText && (
                            <span className="rounded-chip bg-surface px-2 py-0.5 text-[11px] font-bold text-accent">
                              {item.badgeText}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-fg3">↵</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 하단 단축키 안내 푸터 */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hair bg-surface2/45 px-4 py-2 text-[11px] text-fg3">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] font-bold text-fg2">
                    ↑↓
                  </kbd>{' '}
                  이동
                </span>
                <span>
                  <kbd className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] font-bold text-fg2">
                    Enter
                  </kbd>{' '}
                  바로가기
                </span>
                <span>
                  <kbd className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] font-bold text-fg2">
                    ESC
                  </kbd>{' '}
                  닫기
                </span>
              </div>
              <span>선수 · 10개 구단 · 2008~2026 전 시즌 통합 색인</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
