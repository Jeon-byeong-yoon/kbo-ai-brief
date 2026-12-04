'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from './ThemeToggle';
import { GlobalCommandPalette } from './GlobalCommandPalette';
import { BallIcon, ChevronDownIcon } from './ui/Icons';
import { TEAM_CODES, TEAM_ASSETS } from '@/lib/team-assets';

interface HeaderProps {
  favoriteTeam: string;
  onFavoriteTeamChange: (teamCode: string) => void;
}

const NAV = [
  { href: '/', label: '대시보드', match: '/' },
  { href: '/records', label: '기록실', match: '/records' },
  { href: '/teams', label: '구단 분석', match: '/teams' },
  { href: '/predictions', label: '우승 확률', match: '/predictions' },
  { href: '/postseason', label: '포스트시즌', match: '/postseason' },
  { href: '/compare', label: '선수 비교', match: '/compare' },
  { href: '/fa', label: 'FA 시장', match: '/fa' },
];

export const Header: React.FC<HeaderProps> = ({ favoriteTeam, onFavoriteTeamChange }) => {
  const pathname = usePathname();
  const favoriteAsset =
    favoriteTeam === 'NONE' ? undefined : TEAM_ASSETS[favoriteTeam as keyof typeof TEAM_ASSETS];
  const favoriteLabel = favoriteAsset?.name ?? '없음';
  const favoriteShortLabel = favoriteAsset?.shortName ?? '없음';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-[56px] max-w-shell items-center justify-between gap-2 px-3.5 sm:h-[60px] sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 shrink items-center gap-2 sm:gap-2.5">
          <BallIcon size={22} className="shrink-0 text-fg sm:h-6 sm:w-6" />
          <Link href="/" className="truncate text-[15.5px] font-bold tracking-[-0.03em] text-fg sm:text-[16.5px]">
            <span className="sm:hidden">KBO Brief</span>
            <span className="hidden sm:inline">KBO AI Brief</span>
          </Link>

          <nav className="ml-2 hidden gap-0.5 lg:flex">
            {NAV.map((item) => {
              const targetHref =
                item.href === '/teams'
                  ? `/teams/${favoriteAsset ? favoriteTeam : 'SAMSUNG'}`
                  : item.href;
              const active = item.match === '/' ? pathname === '/' : pathname.startsWith(item.match);
              return (
                <Link
                  key={item.href}
                  href={targetHref}
                  className={`rounded-chip px-2.5 py-1.5 text-[13px] transition-colors ${
                    active ? 'bg-surface2 font-semibold text-fg' : 'font-medium text-fg2 hover:text-fg'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <GlobalCommandPalette />

          <label className="relative flex h-[34px] items-center gap-1 rounded-control border border-line bg-surface pl-2.5 pr-2 sm:gap-1.5 sm:pl-3 sm:pr-2.5">
            <span className="text-2xs font-semibold tracking-wide text-fg3">MY</span>
            <span className="max-w-[56px] truncate text-[12.5px] font-semibold tracking-[-0.01em] text-fg sm:hidden">
              {favoriteShortLabel}
            </span>
            <span className="hidden max-w-[92px] truncate text-[13px] font-semibold tracking-[-0.01em] text-fg sm:inline">
              {favoriteLabel}
            </span>
            <ChevronDownIcon className="text-fg3" />
            <select
              value={favoriteTeam}
              onChange={(e) => onFavoriteTeamChange(e.target.value)}
              aria-label="관심 구단"
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              <option value="NONE">없음</option>
              {TEAM_CODES.map((code) => (
                <option key={code} value={code}>
                  {TEAM_ASSETS[code].name}
                </option>
              ))}
            </select>
          </label>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};
