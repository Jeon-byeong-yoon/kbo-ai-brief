import { describe, expect, it } from 'vitest';
import { buildHistoricalFAArchive, HISTORICAL_MEGA_CONTRACTS } from '@/lib/fa-history';

describe('fa-history archive and WAR efficiency engine', () => {
  it('contains verified 2008~2026 mega contracts led by Kim Ju-won (310억), Koo Ja-wook (308억), and Noh Si-hwan (307억)', () => {
    const archive = buildHistoricalFAArchive();
    expect(archive.contracts.length).toBe(HISTORICAL_MEGA_CONTRACTS.length);
    expect(archive.contracts.length).toBeGreaterThanOrEqual(30);

    expect(archive.summary.highestTotal.name).toBe('김주원');
    expect(archive.summary.highestTotal.totalEok).toBe(310);
    expect(archive.summary.highestTotal.totalYears).toBe(10);
    expect(archive.summary.highestTotal.aavEok).toBe(31.0);
    expect(archive.summary.highestTotal.status).toBe('UPCOMING');

    expect(archive.contracts[1].name).toBe('구자욱');
    expect(archive.contracts[1].totalEok).toBe(308);
    expect(archive.contracts[1].aavEok).toBe(38.5);

    expect(archive.contracts[2].name).toBe('노시환');
    expect(archive.contracts[2].totalEok).toBe(307);
    expect(archive.contracts[2].totalYears).toBe(11);

    expect(archive.summary.highestAav.name).toBe('원태인');
    expect(archive.summary.highestAav.aavEok).toBe(48.8);
  });

  it('automatically computes actual contract-period stats and WAR cost efficiency from 2017~2026 snapshots', () => {
    const archive = buildHistoricalFAArchive();

    // 양의지 2019~2022 NC 4년 125억 (전설적 혜자 계약 검증)
    const yangNC = archive.contracts.find((c) => c.id === 'yangyj-2018-nc')!;
    expect(yangNC.status).toBe('COMPLETED');
    expect(yangNC.elapsedSeasons).toBe(4);
    expect(yangNC.totalWar).not.toBeNull();
    expect(yangNC.totalWar!).toBeGreaterThan(15);
    expect(yangNC.costPerWarEok).not.toBeNull();
    expect(yangNC.valueGrade).toBe('초혜자');

    // 구자욱 2022~2026 삼성 5년 120억 (완료 계약 검증)
    const kooSam = archive.contracts.find((c) => c.id === 'koo-2022-samsung')!;
    expect(kooSam.status).toBe('COMPLETED');
    expect(kooSam.elapsedSeasons).toBe(5);
    expect(kooSam.totalWar).toBeGreaterThan(15);
    expect(kooSam.performanceSummary).toContain('홈런');

    // 강백호 2026~2029 한화 4년 100억 (1시즌 진행 중 검증)
    const kangHanwha = archive.contracts.find((c) => c.id === 'kangbh-2025-hanwha')!;
    expect(kangHanwha.status).toBe('ACTIVE');
    expect(kangHanwha.elapsedSeasons).toBe(1);
    expect(kangHanwha.totalWar).toBeGreaterThan(2);
  });
});
