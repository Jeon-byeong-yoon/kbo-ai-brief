import { describe, it, expect } from 'vitest';
import { answerChatQuestion } from './chat-engine';
import { getContextualSuggestions } from './chat-faq';

describe('free built-in KBO chat engine (12 intents + honest fallback)', () => {
  it('answers app FAQ questions (feature tour, PWA install & WAR source)', () => {
    const tour = answerChatQuestion('이 앱 어떤 기능들이 있어?');
    expect(tour.intent).toBe('APP_FAQ');
    expect(tour.title).toContain('주요 기능');
    expect(tour.rows).toHaveLength(6);
    expect(tour.links.length).toBeGreaterThanOrEqual(4);

    const newbie = answerChatQuestion('처음 왔는데 뭐 할 수 있어?');
    expect(newbie.intent).toBe('APP_FAQ');
    expect(newbie.title).toContain('주요 기능');

    const pwa = answerChatQuestion('휴대폰 앱 어떻게 설치해?');
    expect(pwa.intent).toBe('APP_FAQ');
    expect(pwa.title).toContain('PWA');

    const war = answerChatQuestion('스탯티즈 WAR이랑 왜 달라?');
    expect(war.intent).toBe('APP_FAQ');
    expect(war.summary).toContain('스포츠투아이');
  });

  it('answers 2027 foreign 3+1 roster and pending slot queries', () => {
    const pending = answerChatQuestion('외국인 아직 미정인 팀 모아줘');
    expect(pending.intent).toBe('FOREIGN_ROSTER_2027');
    expect(pending.rows?.length).toBeGreaterThanOrEqual(3);
    expect(pending.rows?.every((r) => r.value === '아직 미정')).toBe(true);

    const doosan = answerChatQuestion('두산 외국인 현황');
    expect(doosan.intent).toBe('FOREIGN_ROSTER_2027');
    expect(doosan.title).toContain('두산');
    expect(doosan.rows).toHaveLength(4);
  });

  it('answers 2027 standings & championship preview queries', () => {
    const top = answerChatQuestion('2027 우승 확률 1위 팀은?');
    expect(top.intent).toBe('SEASON_2027_PREVIEW');
    expect(top.rows).toHaveLength(5);

    const ssg = answerChatQuestion('SSG 2027 예상 순위');
    expect(ssg.intent).toBe('SEASON_2027_PREVIEW');
    expect(ssg.title).toContain('SSG');
    expect(ssg.rows?.some((r) => r.label.includes('구자욱'))).toBe(true);
  });

  it('answers FA market and historical mega contract queries', () => {
    const koo = answerChatQuestion('구자욱 FA 계약 얼마야?');
    expect(koo.intent).toBe('FA_MARKET');
    expect(koo.summary).toContain('308억');

    const unsigned = answerChatQuestion('아직 미계약 FA 누구 남았어?');
    expect(unsigned.intent).toBe('FA_MARKET');
    expect(unsigned.rows?.length).toBeGreaterThan(0);

    const hist = answerChatQuestion('역대 최고액 FA Top 5');
    expect(hist.intent).toBe('FA_HISTORY');
    expect(hist.rows?.[0].label).toContain('김주원');
  });

  it('answers all-time team WAR ranking and franchise Best 10 queries', () => {
    const topWar = answerChatQuestion('역대 팀 WAR 1위 누구야?');
    expect(topWar.intent).toBe('TEAM_WAR_RANKING');
    expect(topWar.title).toContain('2025 LG');

    const doosan18 = answerChatQuestion('2018 두산 팀 WAR 알려줘');
    expect(doosan18.intent).toBe('TEAM_WAR_RANKING');
    expect(doosan18.title).toContain('2018 두산');

    const best10 = answerChatQuestion('LG 역대 베스트10');
    expect(best10.intent).toBe('TEAM_BEST10');
    expect(best10.title).toContain('LG');
  });

  it('answers pitcher PTS repertoire, milestones, postseason, and player/team season queries', () => {
    const pitch = answerChatQuestion('원태인 구종이랑 구속 알려줘');
    expect(pitch.intent).toBe('PLAYER_PITCH_MIX');
    expect(pitch.rows?.length).toBeGreaterThan(0);

    const milestone = answerChatQuestion('최정 550홈런 몇 개 남았어?');
    expect(milestone.intent).toBe('ALL_TIME_MILESTONE');
    expect(milestone.title).toContain('최정');

    const ps = answerChatQuestion('2026 한국시리즈 우승팀은?');
    expect(ps.intent).toBe('POSTSEASON_HISTORY');
    expect(ps.title).toContain('삼성');

    const player = answerChatQuestion('2026 오스틴 딘 성적');
    expect(player.intent).toBe('PLAYER_SEASON');
    expect(player.title).toContain('오스틴');

    const team = answerChatQuestion('2026 삼성 순위');
    expect(team.intent).toBe('TEAM_SEASON');
    expect(team.title).toContain('삼성');
  });

  it('answers 2027 team depth chart queries (starting lineup & rotation)', () => {
    const lineup = answerChatQuestion('SSG 2027 주전 라인업');
    expect(lineup.intent).toBe('TEAM_DEPTH_CHART');
    expect(lineup.title).toContain('SSG');
    expect(lineup.rows?.some((r) => r.label.includes('구자욱'))).toBe(true);

    const rot = answerChatQuestion('삼성 선발 로테이션');
    expect(rot.intent).toBe('TEAM_DEPTH_CHART');
    expect(rot.title).toContain('삼성');
  });

  it('returns an honest fallback with contextual suggestions for out-of-scope questions', () => {
    const fb = answerChatQuestion('오늘 저녁 메뉴 추천해줘', '/predictions');
    expect(fb.intent).toBe('FALLBACK_HELP');
    expect(fb.followUps).toEqual(getContextualSuggestions('/predictions'));
  });
});
