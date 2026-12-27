import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KBO Brief',
    short_name: 'KBO Brief',
    description:
      'KBO 실시간 경기 스코어, 2008–2026 연도별 기록실, 시대 변천사, 통산 랭킹, 포스트시즌 대진표 및 FA 시장 데이터 앱',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F4F5F7',
    theme_color: '#002561',
    lang: 'ko',
    categories: ['sports', 'news'],
    icons: [
      {
        src: '/icons/icon-192.png?v=2',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: '기록실 · 타이틀 홀더',
        short_name: '기록실',
        url: '/records',
        icons: [{ src: '/icons/icon-192.png?v=2', sizes: '192x192' }],
      },
      {
        name: 'FA 시장 · 역대 대형 계약',
        short_name: 'FA 시장',
        url: '/fa',
        icons: [{ src: '/icons/icon-192.png?v=2', sizes: '192x192' }],
      },
      {
        name: '포스트시즌 · 드림 매치',
        short_name: '포스트시즌',
        url: '/postseason',
        icons: [{ src: '/icons/icon-192.png?v=2', sizes: '192x192' }],
      },
      {
        name: '2027 순위 예측 · 외인 3+1',
        short_name: '2027 예측',
        url: '/predictions',
        icons: [{ src: '/icons/icon-192.png?v=2', sizes: '192x192' }],
      },
    ],
  };
}
