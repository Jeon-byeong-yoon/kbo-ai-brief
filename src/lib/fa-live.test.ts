import { describe, expect, it } from 'vitest';
import {
  detectConfirmedContractsFromRss,
  extractLiveBuzzFromRss,
  parseGoogleNewsRss,
  type RssNewsItem,
} from '@/lib/fa-live';

describe('fa-live multi-outlet consensus detector', () => {
  const unsigned = [
    { name: '구자욱', team: 'SAMSUNG' as const },
    { name: '원태인', team: 'SAMSUNG' as const },
    { name: '홍창기', team: 'LG' as const },
    { name: '김상수', team: 'KT' as const },
  ];
  const allNames = unsigned.map((u) => u.name);

  it('detects confirmed transfer and retention contracts when 2+ outlets agree', () => {
    const items: RssNewsItem[] = [
      {
        title: '삼성 떠나는 구자욱, SSG와 8년 총액 308억원 FA 계약 - 연합뉴스',
        link: 'https://example.com/1',
        pubDate: new Date('2026-12-03T05:35:00Z'),
      },
      {
        title: 'SSG, FA 최대어 구자욱 8년 308억 영입 공식발표 - 한겨레',
        link: 'https://example.com/2',
        pubDate: new Date('2026-12-03T05:40:00Z'),
      },
      {
        title: 'LG 홍창기, 5년 110억원 잔류 계약 체결 - 스포츠조선',
        link: 'https://example.com/3',
        pubDate: new Date('2026-12-05T02:00:00Z'),
      },
      {
        title: '홍창기, 5년 총액 110억 LG 잔류 확정 - OSEN',
        link: 'https://example.com/4',
        pubDate: new Date('2026-12-05T02:10:00Z'),
      },
    ];

    const detected = detectConfirmedContractsFromRss(items, unsigned, allNames);
    expect(detected['구자욱']).toMatchObject({
      team: 'SSG',
      years: '8년',
      maxEok: 308,
      announced: '2026-12-03',
      liveDetected: true,
      confirmedOutlets: 2,
    });
    expect(detected['홍창기']).toMatchObject({
      team: 'LG',
      years: '5년',
      maxEok: 110,
      announced: '2026-12-05',
      liveDetected: true,
      confirmedOutlets: 2,
    });
    expect(detected['원태인']).toBeUndefined();
  });

  it('rejects rumors, single-outlet reports, cross-player headlines, and pre-window articles', () => {
    const items: RssNewsItem[] = [
      // 추측성 루머 (2개 언론사라도 '전망'/'유력' 배제)
      {
        title: '원태인, 삼성 6년 180억 잔류 계약 유력 - 매체A',
        link: 'https://example.com/r1',
        pubDate: new Date('2026-12-04T02:00:00Z'),
      },
      {
        title: '원태인 6년 180억원 삼성 잔류 전망 - 매체B',
        link: 'https://example.com/r2',
        pubDate: new Date('2026-12-04T02:05:00Z'),
      },
      // 타 선수 계약 기사에서 동반 언급된 경우 교차 오탐 방지
      {
        title: '구자욱 8년 308억 SSG 계약, 원태인 삼성 잔류 계약 속도 - 매체C',
        link: 'https://example.com/c1',
        pubDate: new Date('2026-12-04T03:00:00Z'),
      },
      {
        title: '구자욱 8년 308억 SSG 계약…원태인도 삼성 계약 주목 - 매체D',
        link: 'https://example.com/c2',
        pubDate: new Date('2026-12-04T03:05:00Z'),
      },
      // 1개 언론사 단독 기사만 있는 경우 (최소 2개 언론사 합의 미충족)
      {
        title: 'KT 김상수, 2년 12억 5천만 잔류 계약 - 매체E',
        link: 'https://example.com/s1',
        pubDate: new Date('2026-12-04T04:00:00Z'),
      },
    ];

    const detected = detectConfirmedContractsFromRss(items, unsigned, allNames);
    expect(Object.keys(detected)).toHaveLength(0);
  });

  it('parses Google News RSS XML cleanly', () => {
    const xml = `
      <rss><channel>
        <item>
          <title><![CDATA[구자욱, SSG와 8년 308억 계약 - 연합뉴스]]></title>
          <link>https://news.google.com/rss/articles/abc</link>
          <pubDate>Thu, 03 Dec 2026 05:36:26 GMT</pubDate>
        </item>
      </channel></rss>
    `;
    const items = parseGoogleNewsRss(xml);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('구자욱, SSG와 8년 308억 계약 - 연합뉴스');
    expect(items[0].link).toBe('https://news.google.com/rss/articles/abc');
  });

  it('extracts per-player live team mentions while excluding cross-player headlines', () => {
    const now = new Date('2026-12-04T06:00:00Z').getTime();
    const items: RssNewsItem[] = [
      {
        title: 'NC, FA 최대어 원태인 잡는다 - 연합뉴스',
        link: 'https://example.com/b1',
        pubDate: new Date('2026-12-04T03:00:00Z'),
      },
      {
        title: '3년간 외부 FA 없던 NC, 원태인 영입전 총력 - 스포츠조선',
        link: 'https://example.com/b2',
        pubDate: new Date('2026-12-04T02:00:00Z'),
      },
      {
        // 구자욱과 동시 언급된 기사는 SSG 오염 방지를 위해 제외
        title: '구자욱은 SSG 갔다…원태인은 어디로 - OSEN',
        link: 'https://example.com/b3',
        pubDate: new Date('2026-12-04T01:00:00Z'),
      },
    ];

    const buzz = extractLiveBuzzFromRss(items, unsigned, allNames, now);
    expect(buzz['원태인']?.teamMentions.NC).toBe(2);
    expect(buzz['원태인']?.teamMentions.SSG).toBeUndefined();
    expect(buzz['원태인']?.topHeadlines).toHaveLength(2);
  });
});
