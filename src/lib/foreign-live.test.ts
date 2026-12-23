import { describe, it, expect } from 'vitest';
import {
  applyLiveForeignSignings,
  detectConfirmedForeignSigningsFromRss,
} from './foreign-live';
import { FOREIGN_ROSTERS_2027 } from './season-2027-preview';
import type { RssNewsItem } from './fa-live';

describe('live 2027 foreign player contract detection (multi-outlet consensus + anti-rumor)', () => {
  it('detects confirmed foreign signings when 2+ independent outlets report same player & dollar figure', () => {
    const items: RssNewsItem[] = [
      {
        title: '[오피셜] 두산 베어스, 새 외국인 타자 타일러 록클리어 총액 100만 달러 영입 확정 - 스포츠조선',
        link: 'https://example.com/1',
        pubDate: new Date('2026-12-24T02:00:00Z'),
      },
      {
        title: '두산, 우타 거포 타일러 록클리어 100만 달러 계약 발표 - OSEN',
        link: 'https://example.com/2',
        pubDate: new Date('2026-12-24T02:30:00Z'),
      },
      {
        title: 'NC 다이노스, 새 외국인 투수 데이비드 스미스 총액 95만 달러 영입 - 연합뉴스',
        link: 'https://example.com/3',
        pubDate: new Date('2026-12-24T03:00:00Z'),
      },
      {
        title: 'NC, 우완 선발 데이비드 스미스와 95만 달러 계약 체결 - 마이데일리',
        link: 'https://example.com/4',
        pubDate: new Date('2026-12-24T03:15:00Z'),
      },
    ];

    const detected = detectConfirmedForeignSigningsFromRss(items, FOREIGN_ROSTERS_2027, 2);
    const locklear = detected.find((d) => d.teamCode === 'DOOSAN' && d.category === 'FOREIGN_HITTER');
    const ncPitcher = detected.find((d) => d.teamCode === 'NC' && d.category === 'FOREIGN_PITCHER');

    expect(locklear).toBeDefined();
    expect(locklear?.name).toBe('타일러 록클리어');
    expect(locklear?.contractText).toBe('총액 100만 달러');
    expect(locklear?.confirmedOutlets).toBe(2);

    expect(ncPitcher).toBeDefined();
    expect(ncPitcher?.name).toBe('데이비드 스미스');
    expect(ncPitcher?.contractText).toBe('총액 95만 달러');

    const merged = applyLiveForeignSignings(FOREIGN_ROSTERS_2027, detected);
    const doosanHitter = merged.DOOSAN.find((s) => s.category === 'FOREIGN_HITTER')!;
    expect(doosanHitter.status).toBe('신규 영입');
    expect(doosanHitter.name).toBe('타일러 록클리어');
    expect(doosanHitter.liveDetected).toBe(true);
  });

  it('rejects rumor, medical-test, or single-outlet headlines to prevent false positives', () => {
    const rumorItems: RssNewsItem[] = [
      {
        title: '두산, 우완 스펜서 비벤스 100만 달러 영입 유력…메디컬 테스트 조율 - 머니투데이',
        link: 'https://example.com/r1',
        pubDate: new Date('2026-12-23T04:00:00Z'),
      },
      {
        title: '두산, 스펜서 비벤스 100만 달러 계약 임박? - 스포츠동아',
        link: 'https://example.com/r2',
        pubDate: new Date('2026-12-23T05:00:00Z'),
      },
      {
        // 단독 1개 언론사만 확정 보도 → 합의 미달
        title: '[단독] 두산, 스펜서 비벤스 총액 100만 달러 영입 확정 - 스포츠서울',
        link: 'https://example.com/r3',
        pubDate: new Date('2026-12-23T06:00:00Z'),
      },
    ];

    const detected = detectConfirmedForeignSigningsFromRss(rumorItems, FOREIGN_ROSTERS_2027, 2);
    expect(detected).toHaveLength(0);
  });
});
