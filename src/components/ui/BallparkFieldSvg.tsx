'use client';

import React, { useId } from 'react';

/**
 * 실제 야구장 그라운드(외야 줄무늬 천연 잔디 · 워닝트랙 · 내야 클레이 흙 · 투수 마운드/투수판 · 흰 석회 파울라인 · 베이스)
 * SVG 배경 컴포넌트. CSS 변수(--field-bg, --grass-a/b, --dirt 등)를 사용해
 * 라이트(낮 경기)와 다크(야간 경기) 테마를 자동 전환한다.
 */
export const BallparkFieldSvg: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const stripeId = `ballpark-stripes-${uid}`;

  return (
    <svg
      viewBox="0 0 600 520"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        {/* 깎은 외야 천연 잔디 사선 줄무늬 패턴 */}
        <pattern
          id={stripeId}
          width="36"
          height="36"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-38)"
        >
          <rect width="18" height="36" fill="var(--grass-a)" />
          <rect x="18" width="18" height="36" fill="var(--grass-b)" />
        </pattern>
      </defs>

      {/* 파울 지역 짙은 잔디 바탕 */}
      <rect width="600" height="520" fill="var(--field-bg)" />

      {/* 외야 워닝트랙 (클레이 흙 테두리) */}
      <path d="M 300 455 L 22 177 A 385 385 0 0 1 578 177 Z" fill="var(--warning-track)" />

      {/* 외야 천연 잔디 (줄무늬 패턴) */}
      <path d="M 300 455 L 44 199 A 352 352 0 0 1 556 199 Z" fill={`url(#${stripeId})`} />

      {/* 외야 펜스 라인 */}
      <path
        d="M 22 177 A 385 385 0 0 1 578 177"
        fill="none"
        stroke="var(--field-fence)"
        strokeWidth="3"
      />

      {/* 내야 클레이 흙 아크 (Infield Dirt Skin) */}
      <path d="M 300 462 L 154 316 A 192 192 0 0 1 446 316 Z" fill="var(--dirt)" />

      {/* 내야 안쪽 잔디 다이아몬드 */}
      <polygon points="300,248 392,340 300,432 208,340" fill="var(--infield-grass)" />

      {/* 홈플레이트 원형 흙 & 투수 마운드 */}
      <circle cx="300" cy="445" r="24" fill="var(--dirt)" />
      <circle
        cx="300"
        cy="340"
        r="21"
        fill="var(--dirt)"
        stroke="var(--dirt-dark)"
        strokeWidth="1.5"
      />
      {/* 투수판 (Rubber) */}
      <rect x="292" y="338" width="16" height="4" rx="1" fill="#FFFFFF" />

      {/* 좌·우 파울 라인 (흰 석회선) */}
      <line x1="300" y1="455" x2="22" y2="177" stroke="var(--chalk)" strokeWidth="2.2" />
      <line x1="300" y1="455" x2="578" y2="177" stroke="var(--chalk)" strokeWidth="2.2" />

      {/* 내야 베이스 라인 */}
      <polygon
        points="300,236 404,340 300,444 196,340"
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.3"
      />

      {/* 1·2·3루 흰 베이스 & 홈플레이트 */}
      <rect x="294" y="230" width="12" height="12" transform="rotate(45 300 236)" fill="#FFFFFF" />
      <rect x="398" y="334" width="12" height="12" transform="rotate(45 404 340)" fill="#FFFFFF" />
      <rect x="190" y="334" width="12" height="12" transform="rotate(45 196 340)" fill="#FFFFFF" />
      <polygon points="300,452 293,445 293,438 307,438 307,445" fill="#FFFFFF" />
    </svg>
  );
};
