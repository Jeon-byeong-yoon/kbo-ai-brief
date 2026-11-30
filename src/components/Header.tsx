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
  { href: '/', label: '대시보드' },
  { href: '/records', label: '기록실' },
  { href: '/predictions', label: '우승 확률' },
  { href: '/postseason', label: '포스트시즌' },
  { href: '/compare', label: '선수 비교' },
  { href: '/fa', label: 'FA 시장' },
];

export const Header: React.FC<HeaderProps> = ({ favoriteTeam, onFavoriteTeamChange }) => {
  const pathname = usePathname();
  const favoriteLabel =
    favoriteTeam === 'NONE' ? '없음' : (TEAM_ASSETS[favoriteTeam as keyof typeof TEAM_ASSETS]?.name ?? '없음');

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-[60px] max-w-shell items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 shrink items-center gap-2.5">
          <BallIcon size={24} className="shrink-0 text-fg" />
          <Link href="/" className="truncate text-[16.5px] font-bold tracking-[-0.03em] text-fg">
            KBO AI Brief
          </Link>

          <nav className="ml-2 hidden gap-0.5 lg:flex">
            {NAV.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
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

        <div className="flex shrink-0 items-center gap-2">
          <GlobalCommandPalette />

          <label className="relative flex h-[34px] items-center gap-1.5 rounded-control border border-line bg-surface pl-3 pr-2.5">
            <span className="text-2xs font-semibold tracking-wide text-fg3">MY</span>
            <span className="max-w-[92px] truncate text-[13px] font-semibold tracking-[-0.01em] text-fg">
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
      <nav className="mx-auto flex max-w-shell gap-1 overflow-x-auto border-t border-hair px-4 py-1.5 sm:px-6 lg:hidden" aria-label="주요 메뉴">
        {NAV.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-chip px-3 py-1.5 text-[12.5px] ${active ? 'bg-surface2 font-semibold text-fg' : 'font-medium text-fg2'}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
};
