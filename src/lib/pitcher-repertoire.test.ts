import { describe, expect, it } from 'vitest';
import {
  getPitcherScoutingReport,
  TOTAL_SCOUTED_PITCHERS,
} from './pitcher-repertoire';

describe('Pitcher repertoire & velocity scouting report engine', () => {
  it('loads official PTS repertoire data for 200+ KBO pitchers', () => {
    expect(TOTAL_SCOUTED_PITCHERS).toBeGreaterThanOrEqual(200);
  });

  it('builds Gwak Bin (68220) scouting report with 152km/h 4-seam fastball and velocity differential', () => {
    const gwak = getPitcherScoutingReport('68220', '곽빈');
    expect(gwak).not.toBeNull();
    expect(gwak!.name).toBe('곽빈');
    expect(gwak!.primaryPitch.type).toBe('FAST');
    expect(gwak!.primaryPitch.speed).toBe(152);
    expect(gwak!.maxAvgSpeed).toBe(152);
    expect(gwak!.speedTunnelDifferential).toBeGreaterThanOrEqual(15);
    expect(gwak!.fastballShare).toBeGreaterThan(50);
    expect(gwak!.arsenalStyle).toContain('파이어볼러');
  });

  it('builds Ko Young-pyo (64001) and Won Tae-in (69446) scouting reports accurately', () => {
    const ko = getPitcherScoutingReport('64001', '고영표');
    expect(ko).not.toBeNull();
    expect(ko!.primaryPitch.type).toBe('CHUP'); // 고영표 주무기 체인지업 41.8%
    expect(ko!.arsenalStyle).toContain('오프스피드');

    const won = getPitcherScoutingReport('69446', '원태인');
    expect(won).not.toBeNull();
    expect(won!.pitches.map((p) => p.type)).toContain('CHUP');
    expect(won!.maxAvgSpeed).toBe(145);
  });
});
