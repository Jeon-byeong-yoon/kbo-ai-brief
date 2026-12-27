import type { Metadata, Viewport } from 'next';
import { Barlow_Condensed } from 'next/font/google';
import './globals.css';
import { THEME_STORAGE_KEY } from '@/lib/theme';
import { MobileAppShell } from '@/components/MobileAppShell';
import { ChatAssistant } from '@/components/ChatAssistant';

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-barlow-condensed',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'KBO Brief - 준실시간 KBO 야구 경기 정보 & 데이터 분석',
  description:
    'KBO 리그 경기 실시간 스코어, 팀 순위, 2008–2026 연도별 기록실, 시대 변천사, 통산 랭킹, 포스트시즌 대진표, FA 시장까지 보는 야구 데이터 웹앱입니다.',
  applicationName: 'KBO Brief',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'KBO Brief',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png?v=2', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#002561' },
    { media: '(prefers-color-scheme: dark)', color: '#071738' },
  ],
};

/**
 * 저장해 둔 테마를 첫 페인트 전에 심는다. 이게 없으면 다크를 고른 사용자에게
 * 흰 화면이 한 프레임 번쩍인다. 고른 적이 없으면 아무것도 하지 않고,
 * CSS 의 prefers-color-scheme 이 시스템 설정을 따라간다.
 */
const themeBootstrap = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={barlowCondensed.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="min-h-screen bg-bg pb-[calc(64px+env(safe-area-inset-bottom))] font-sans text-fg antialiased lg:pb-0">
        {children}
        <MobileAppShell />
        <ChatAssistant />
      </body>
    </html>
  );
}
