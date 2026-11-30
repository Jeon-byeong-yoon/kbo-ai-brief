import { describe, expect, it } from 'vitest';
import {
  buildSeedPlayers,
  buildStaticCommandCatalog,
  filterGlobalCommands,
} from './command-palette';

describe('Cmd+K Global Command Palette catalog & multi-entity search', () => {
  const catalog = buildStaticCommandCatalog(2026);
  const seedPlayers = buildSeedPlayers();

  it('builds static catalog containing all 10 KBO teams, seasons 2008-2026, and featured actions', () => {
    const teams = catalog.filter((c) => c.category === 'TEAM');
    expect(teams).toHaveLength(10);

    const seasons = catalog.filter((c) => c.category === 'SEASON');
    expect(seasons.length).toBeGreaterThanOrEqual(19 * 2);

    expect(seedPlayers.length).toBeGreaterThanOrEqual(50);
  });

  it('prioritizes exact player, team, and season matches when filtering by query', () => {
    const kimResults = filterGlobalCommands('김도영', catalog, seedPlayers);
    expect(kimResults.length).toBeGreaterThan(0);
    expect(kimResults[0].category).toBe('PLAYER');
    expect(kimResults[0].href).toBe('/players/52605');

    const teamResults = filterGlobalCommands('삼성', catalog, seedPlayers);
    expect(teamResults.some((r) => r.href === '/teams/SAMSUNG')).toBe(true);

    const yearResults = filterGlobalCommands('2015 포스트시즌', catalog, seedPlayers);
    expect(yearResults.some((r) => r.href === '/postseason?year=2015')).toBe(true);
  });
});
