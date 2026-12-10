import type { GoldenGloveCategoryKey, GoldenGloveSlotId } from './golden-glove';

export const GOLDEN_GLOVE_SOURCE = 'https://koreabaseball.com/Player/Awards/GoldenGlove.aspx';
export const GOLDEN_GLOVE_VOTE_SOURCE = 'https://www.spotvnews.co.kr/news/articleView.html?idxno=1024193';

type OfficialWinner = {
  slotId: GoldenGloveSlotId;
  category: GoldenGloveCategoryKey;
  shortLabel: string;
  playerId: string;
  name: string;
  team: string;
  votes: number;
  seasonTeam?: string;
};

export const GOLDEN_GLOVE_RESULTS: Partial<Record<number, {
  announcedOn: string;
  totalVotes: number;
  winners: OfficialWinner[];
}>> = {
  2026: {
    announcedOn: '2026-12-08',
    totalVotes: 337,
    winners: [
      { slotId: 'P', category: 'PITCHER', shortLabel: '투수 (P)', playerId: '68220', name: '곽빈', team: '두산', votes: 268 },
      { slotId: 'C', category: 'CATCHER', shortLabel: '포수 (C)', playerId: '52764', name: '허인서', team: '한화', votes: 303 },
      { slotId: '1B', category: 'FIRST_BASE', shortLabel: '1루수 (1B)', playerId: '53123', name: '오스틴', team: 'LG', votes: 317 },
      { slotId: '2B', category: 'SECOND_BASE', shortLabel: '2루수 (2B)', playerId: '62907', name: '박민우', team: 'NC', votes: 302 },
      { slotId: '3B', category: 'THIRD_BASE', shortLabel: '3루수 (3B)', playerId: '52605', name: '김도영', team: 'KIA', votes: 327 },
      { slotId: 'SS', category: 'SHORTSTOP', shortLabel: '유격수 (SS)', playerId: '67893', name: '박성한', team: 'SSG', votes: 287 },
      { slotId: 'OF1', category: 'OUTFIELD', shortLabel: '외야수 #1', playerId: '56034', name: '힐리어드', team: 'KT', votes: 268 },
      { slotId: 'OF2', category: 'OUTFIELD', shortLabel: '외야수 #2', playerId: '54529', name: '레이예스', team: '롯데', votes: 257 },
      { slotId: 'OF3', category: 'OUTFIELD', shortLabel: '외야수 #3', playerId: '62404', name: '구자욱', team: 'SSG', votes: 227, seasonTeam: '삼성' },
      { slotId: 'DH', category: 'DH', shortLabel: '지명타자 (DH)', playerId: '68050', name: '강백호', team: '한화', votes: 193 },
    ],
  },
};
