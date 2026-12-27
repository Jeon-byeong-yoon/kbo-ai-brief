'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { TEAM_ASSETS, TEAM_CODES, TeamCode } from '@/lib/team-assets';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const INSTALL_DISMISS_KEY = 'kbo_pwa_install_dismissed_v1';

const BOTTOM_TABS = [
  { href: '/', label: '홈', match: (p: string) => p === '/' },
  { href: '/records', label: '기록실', match: (p: string) => p.startsWith('/records') },
  { href: '/postseason', label: '포스트시즌', match: (p: string) => p.startsWith('/postseason') },
  { href: '/fa', label: 'FA 시장', match: (p: string) => p.startsWith('/fa') },
] as const;

const MORE_LINKS = [
  { href: '/predictions', title: '2027 순위 예측 · 외인 3+1', subtitle: '스토브리그 WAR 반영 시뮬레이션 & 외국인·아시아쿼터 계약 현황' },
  { href: '/compare', title: '선수 통산 · 구종 맞대결', subtitle: 'ERA+ / OPS+ 시대 보정 & 공식 PTS 구종 비교' },
  { href: '/records?year=2026&tab=GOLDEN_GLOVE', title: '골든글러브 · MVP 레이스', subtitle: '8개 부문 야구장 다이아몬드 포메이션' },
  { href: '/records?year=2026&tab=LEAGUE_TRENDS', title: 'KBO 시대 변천사 (2008–2026)', subtitle: '타고투저 · 공인구 · ABS 전후 분석' },
  { href: '/records?year=2026&tab=ALL_TIME', title: 'KBO 통산 Top 20 & 대기록', subtitle: '현역 200승 · 550홈런 카운트다운' },
  { href: '/fa?tab=history', title: '역대 대형 FA · 다년계약', subtitle: '김주원 310억 · 구자욱 308억 등 100억 클럽 & WAR 가성비' },
] as const;

function TabIcon({ name, active }: { name: 'home' | 'records' | 'postseason' | 'fa' | 'more'; active: boolean }) {
  const stroke = active ? 2.2 : 1.75;
  switch (name) {
    case 'home':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 001 1h12a1 1 0 001-1V9.5" />
        </svg>
      );
    case 'records':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19h16" />
          <path d="M7 15v-4" />
          <path d="M12 15V7" />
          <path d="M17 15v-6" />
        </svg>
      );
    case 'postseason':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 4h12v4a6 6 0 01-12 0V4z" />
          <path d="M6 6H4a2 2 0 000 4h2" />
          <path d="M18 6h2a2 2 0 010 4h-2" />
          <path d="M12 14v5" />
          <path d="M8 19h8" />
        </svg>
      );
    case 'fa':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 3h5v5" />
          <path d="M21 3l-7 7" />
          <path d="M8 21H3v-5" />
          <path d="M3 21l7-7" />
          <circle cx="12" cy="12" r="2.2" />
        </svg>
      );
    case 'more':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
  }
}

export const MobileAppShell: React.FC = () => {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [isIos, setIsIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(true);
  const [favoriteTeamCode, setFavoriteTeamCode] = useState<TeamCode>('SAMSUNG');

  useEffect(() => {
    const savedTeam = localStorage.getItem('kbo_favorite_team');
    if (savedTeam && TEAM_CODES.includes(savedTeam as TeamCode)) {
      setFavoriteTeamCode(savedTeam as TeamCode);
    } else {
      setFavoriteTeamCode('SAMSUNG');
    }
  }, [moreOpen, pathname]);

  useEffect(() => {
    // 1) 프로덕션에서만 Service Worker 등록 (개발 모드에서는 HMR 충돌 방지를 위해 기존 SW 해제)
    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      } else {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
        if ('caches' in window) {
          caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
            .catch(() => {});
        }
      }
    }

    // 2) 이미 홈 화면 앱(Standalone)으로 실행 중인지 판별
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window);
    setIsIos(ios);

    const dismissed = localStorage.getItem(INSTALL_DISMISS_KEY) === '1';
    setBannerDismissed(dismissed);

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  // 경로가 바뀌면 더보기 시트를 자동으로 닫는다
  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsStandalone(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setMoreOpen(false);
    setInstallGuideOpen(true);
  };

  const dismissBanner = () => {
    setBannerDismissed(true);
    localStorage.setItem(INSTALL_DISMISS_KEY, '1');
  };

  const isMoreActive =
    pathname.startsWith('/predictions') ||
    pathname.startsWith('/compare') ||
    pathname.startsWith('/players') ||
    pathname.startsWith('/teams');

  const showFloatingInstallBar =
    !isStandalone && !bannerDismissed && (Boolean(deferredPrompt) || isIos);

  return (
    <>
      {/* 모바일 브라우저에서만 표시되는 1줄 홈 화면 앱 설치 안내 배너 */}
      {showFloatingInstallBar && (
        <div className="fixed inset-x-3 bottom-[calc(68px+env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-2.5 rounded-card border border-accent/35 bg-surface/95 px-3.5 py-2.5 shadow-pop backdrop-blur-xl lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png?v=2"
              alt="KBO Brief 앱 아이콘"
              className="h-9 w-9 shrink-0 rounded-[9px]"
            />
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-bold text-fg">홈 화면에 앱으로 설치</p>
              <p className="truncate text-[11px] text-fg3">
                {deferredPrompt
                  ? '주소창 없는 풀스크린 앱으로 바로 열기'
                  : 'Safari 공유(↑) → 홈 화면에 추가'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleInstallClick}
              className="rounded-chip bg-accent px-2.5 py-1.5 text-[11.5px] font-bold text-white"
            >
              {deferredPrompt ? '설치' : '방법'}
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="설치 안내 닫기"
              className="flex h-7 w-7 items-center justify-center rounded-chip text-fg3 hover:bg-surface2 hover:text-fg"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* 모바일 전용 하단 탭바 (1024px 미만, iOS Safe-Area 대응) */}
      <nav
        aria-label="모바일 하단 내비게이션"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 lg:hidden"
      >
        <div className="mx-auto grid h-[58px] max-w-shell grid-cols-5">
          {BOTTOM_TABS.map((tab) => {
            const active = tab.match(pathname);
            const iconKey =
              tab.href === '/'
                ? 'home'
                : tab.href === '/records'
                  ? 'records'
                  : tab.href === '/postseason'
                    ? 'postseason'
                    : 'fa';
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
                  active ? 'text-accent' : 'text-fg3 hover:text-fg'
                }`}
              >
                <TabIcon name={iconKey} active={active} />
                <span className={`text-[10.5px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              moreOpen || isMoreActive ? 'text-accent' : 'text-fg3 hover:text-fg'
            }`}
          >
            <TabIcon name="more" active={moreOpen || isMoreActive} />
            <span className={`text-[10.5px] ${moreOpen || isMoreActive ? 'font-bold' : 'font-medium'}`}>
              더보기
            </span>
          </button>
        </div>
      </nav>

      {/* 더보기 바텀 시트 */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto rounded-t-[20px] border-t border-line bg-surface px-4 pb-[calc(20px+env(safe-area-inset-bottom))] pt-3 shadow-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[15px] font-bold text-fg">전체 분석 메뉴</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-chip px-2 py-1 text-xs font-semibold text-fg3 hover:bg-surface2"
              >
                닫기
              </button>
            </div>

            <div className="mt-3 grid gap-2">
              <Link
                href={`/teams/${favoriteTeamCode}#team-history`}
                onClick={() => setMoreOpen(false)}
                className="flex items-center justify-between rounded-control border border-accent/35 bg-accent-soft/45 px-3.5 py-2.5 active:bg-accent-soft"
              >
                <div>
                  <p className="text-[13.5px] font-bold text-fg">
                    구단별 19년 역사 · 프랜차이즈 베스트 10
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-fg2">
                    {TEAM_ASSETS[favoriteTeamCode].shortName} 등 10개 구단 순위·승률 타임라인 &amp; 역대 포지션별 최강자
                  </p>
                </div>
                <span className="text-accent">›</span>
              </Link>
              {MORE_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center justify-between rounded-control border border-line bg-surface2/55 px-3.5 py-2.5 active:bg-surface2"
                >
                  <div>
                    <p className="text-[13.5px] font-bold text-fg">{item.title}</p>
                    <p className="mt-0.5 text-[11.5px] text-fg3">{item.subtitle}</p>
                  </div>
                  <span className="text-fg3">›</span>
                </Link>
              ))}
            </div>

            {!isStandalone && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-control bg-accent px-4 py-3 text-[13.5px] font-bold text-white"
              >
                <span>홈 화면에 앱으로 설치하기</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* iOS / Android 홈 화면 추가 가이드 모달 */}
      {installGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 backdrop-blur-[2px] sm:items-center"
          onClick={() => setInstallGuideOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-card border border-line bg-surface p-5 shadow-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192.png?v=2"
                alt="KBO Brief"
                className="h-12 w-12 rounded-[12px]"
              />
              <div>
                <h3 className="text-[16px] font-bold text-fg">휴대폰 홈 화면에 앱 설치</h3>
                <p className="text-xs text-fg3">스토어 없이 10초 만에 풀스크린 앱으로 실행</p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-fg2">
              <div className="rounded-control border border-line bg-surface2/50 p-3">
                <p className="font-bold text-fg">아이폰 (Safari)</p>
                <p className="mt-1 text-xs">
                  1. 하단 <strong>공유 버튼(□↑)</strong> 터치 → 2. <strong>홈 화면에 추가</strong> 선택 → 3. 우측 상단 <strong>추가</strong>
                </p>
              </div>
              <div className="rounded-control border border-line bg-surface2/50 p-3">
                <p className="font-bold text-fg">안드로이드 (Chrome / 삼성 인터넷)</p>
                <p className="mt-1 text-xs">
                  1. 우측 상단 메뉴(<strong>⋮</strong>) 터치 → 2. <strong>앱 설치</strong> 또는 <strong>홈 화면에 추가</strong> 선택
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setInstallGuideOpen(false)}
              className="mt-4 w-full rounded-control bg-fg py-2.5 text-[13px] font-bold text-surface"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
};
