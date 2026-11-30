/**
 * 네이버 스포츠 KBO 경기 프리뷰(`/schedule/games/{gameId}/preview`)의 `currentPitKindStats` 에서
 * 추출한 KBO 투수 203명의 공식 구종별 구사 비율(%)과 평균 구속(km/h) 스냅샷 및 스카우팅 분석 모듈.
 * 모든 수치는 네이버 공식 PTS(Pitch Tracking System) 집계값이며 임의 생성하지 않는다.
 */

export type PitchCategory = "FASTBALL" | "BREAKING" | "OFFSPEED";

export interface PitcherPitchItem {
  type: string;
  label: string;
  category: PitchCategory;
  /** 구사 비율 (%) */
  rate: number;
  /** 평균 구속 (km/h) */
  speed: number;
}

export interface PitcherScoutingReport {
  playerId: string;
  name: string;
  hitType: string;
  pitches: PitcherPitchItem[];
  primaryPitch: PitcherPitchItem;
  secondaryPitch: PitcherPitchItem | null;
  maxAvgSpeed: number;
  minAvgSpeed: number;
  /** 최고 구속 구종과 최저 구속 변화구 간 구속 편차(km/h) — 완급조절 지표 */
  speedTunnelDifferential: number;
  /** 패스트볼 계열(직구·투심·커터·싱커) 합산 구사율 (%) */
  fastballShare: number;
  /** 브레이킹 계열(슬라이더·스위퍼·커브) 합산 구사율 (%) */
  breakingShare: number;
  /** 오프스피드 계열(체인지업·포크·스플리터) 합산 구사율 (%) */
  offspeedShare: number;
  /** 구종 조합 기반 투구 스타일 분류 */
  arsenalStyle: string;
}

export const PITCH_CODE_LABEL: Record<string, string> = {
  FAST: "직구 (4-Seam)",
  TWOS: "투심 (2-Seam)",
  CUTT: "커터 (Cutter)",
  SLID: "슬라이더 (Slider)",
  SWEE: "스위퍼 (Sweeper)",
  CURV: "커브 (Curveball)",
  CHUP: "체인지업 (Changeup)",
  FORK: "포크볼 (Forkball)",
  SINK: "싱커 (Sinker)",
  KNUC: "너클볼 (Knuckle)",
  SPLI: "스플리터 (Splitter)",
};

export const PITCH_CODE_CATEGORY: Record<string, PitchCategory> = {
  FAST: "FASTBALL",
  TWOS: "FASTBALL",
  CUTT: "FASTBALL",
  SINK: "FASTBALL",
  SLID: "BREAKING",
  SWEE: "BREAKING",
  CURV: "BREAKING",
  CHUP: "OFFSPEED",
  FORK: "OFFSPEED",
  SPLI: "OFFSPEED",
  KNUC: "OFFSPEED",
};

interface RawRepertoireEntry {
  name: string;
  hitType: string;
  kinds: Array<{ type: string; rate: number; speed: number }>;
}

const REPERTOIRE_BY_ID: Record<string, RawRepertoireEntry> = {
  "50030": {
    "name": "소형준",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 47.7,
        "speed": 144
      },
      {
        "type": "CUTT",
        "rate": 24.6,
        "speed": 140
      },
      {
        "type": "CHUP",
        "rate": 18,
        "speed": 131
      }
    ]
  },
  "50040": {
    "name": "데스파이네",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 27.7,
        "speed": 147
      },
      {
        "type": "CURV",
        "rate": 22.3,
        "speed": 124
      },
      {
        "type": "TWOS",
        "rate": 21.8,
        "speed": 146
      }
    ]
  },
  "50126": {
    "name": "이민호",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 51.6,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 35.2,
        "speed": 140
      },
      {
        "type": "CURV",
        "rate": 9.9,
        "speed": 119
      }
    ]
  },
  "50157": {
    "name": "김윤식",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 51.3,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 19.4,
        "speed": 127
      },
      {
        "type": "CHUP",
        "rate": 16.5,
        "speed": 119
      }
    ]
  },
  "50354": {
    "name": "이종민",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 64.1,
        "speed": 137
      },
      {
        "type": "CURV",
        "rate": 15.3,
        "speed": 115
      },
      {
        "type": "CHUP",
        "rate": 13.9,
        "speed": 123
      }
    ]
  },
  "50404": {
    "name": "뷰캐넌",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "CUTT",
        "rate": 38,
        "speed": 141
      },
      {
        "type": "CHUP",
        "rate": 21.3,
        "speed": 132
      },
      {
        "type": "CURV",
        "rate": 15.9,
        "speed": 123
      }
    ]
  },
  "50441": {
    "name": "황동재",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.7,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 38.3,
        "speed": 131
      },
      {
        "type": "FORK",
        "rate": 12.7,
        "speed": 131
      }
    ]
  },
  "50558": {
    "name": "스트레일리",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44.9,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 31,
        "speed": 131
      },
      {
        "type": "CHUP",
        "rate": 19.1,
        "speed": 133
      }
    ]
  },
  "50650": {
    "name": "최용준",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "CHUP",
        "rate": 50,
        "speed": 126
      },
      {
        "type": "FAST",
        "rate": 44.2,
        "speed": 137
      },
      {
        "type": "SLID",
        "rate": 4.8,
        "speed": 128
      }
    ]
  },
  "50720": {
    "name": "남지민",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 51.5,
        "speed": 146
      },
      {
        "type": "SLID",
        "rate": 32.8,
        "speed": 130
      },
      {
        "type": "CURV",
        "rate": 12.2,
        "speed": 118
      }
    ]
  },
  "50859": {
    "name": "오원석",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 52.8,
        "speed": 143
      },
      {
        "type": "CHUP",
        "rate": 31.5,
        "speed": 131
      },
      {
        "type": "CURV",
        "rate": 8.8,
        "speed": 117
      }
    ]
  },
  "50992": {
    "name": "김태경",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 39.4,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 31.2,
        "speed": 131
      },
      {
        "type": "FORK",
        "rate": 20.8,
        "speed": 129
      }
    ]
  },
  "51058": {
    "name": "한차현",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.3,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 29,
        "speed": 131
      },
      {
        "type": "FORK",
        "rate": 22.8,
        "speed": 133
      }
    ]
  },
  "51111": {
    "name": "송승기",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.1,
        "speed": 142
      },
      {
        "type": "SLID",
        "rate": 25.5,
        "speed": 129
      },
      {
        "type": "CHUP",
        "rate": 21.1,
        "speed": 128
      }
    ]
  },
  "51136": {
    "name": "수아레즈",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 41,
        "speed": 147
      },
      {
        "type": "SLID",
        "rate": 24.2,
        "speed": 138
      },
      {
        "type": "CHUP",
        "rate": 13.4,
        "speed": 135
      }
    ]
  },
  "51143": {
    "name": "강효종",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.4,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 40,
        "speed": 134
      },
      {
        "type": "CURV",
        "rate": 14,
        "speed": 127
      }
    ]
  },
  "51230": {
    "name": "김동주",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.4,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 38.9,
        "speed": 133
      },
      {
        "type": "FORK",
        "rate": 15.8,
        "speed": 134
      }
    ]
  },
  "51257": {
    "name": "미란다",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 60.2,
        "speed": 146
      },
      {
        "type": "FORK",
        "rate": 25.5,
        "speed": 129
      },
      {
        "type": "SLID",
        "rate": 7.4,
        "speed": 130
      }
    ]
  },
  "51264": {
    "name": "최승용",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44.5,
        "speed": 142
      },
      {
        "type": "CURV",
        "rate": 17.4,
        "speed": 115
      },
      {
        "type": "SLID",
        "rate": 15.3,
        "speed": 132
      }
    ]
  },
  "51301": {
    "name": "김성진",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 58.7,
        "speed": 145
      },
      {
        "type": "SWEE",
        "rate": 22,
        "speed": 129
      },
      {
        "type": "SLID",
        "rate": 7.6,
        "speed": 133
      }
    ]
  },
  "51439": {
    "name": "몽고메리",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 35.3,
        "speed": 144
      },
      {
        "type": "CUTT",
        "rate": 19.7,
        "speed": 137
      },
      {
        "type": "CHUP",
        "rate": 18.3,
        "speed": 132
      }
    ]
  },
  "51454": {
    "name": "이승현",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 28.6,
        "speed": 143
      },
      {
        "type": "FAST",
        "rate": 24.9,
        "speed": 141
      },
      {
        "type": "CURV",
        "rate": 22,
        "speed": 119
      }
    ]
  },
  "51516": {
    "name": "김진욱",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 49.9,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 29.1,
        "speed": 134
      },
      {
        "type": "CURV",
        "rate": 13.1,
        "speed": 125
      }
    ]
  },
  "51526": {
    "name": "우강훈",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 65.9,
        "speed": 147
      },
      {
        "type": "CURV",
        "rate": 15.9,
        "speed": 122
      },
      {
        "type": "CHUP",
        "rate": 11.4,
        "speed": 125
      }
    ]
  },
  "51619": {
    "name": "멩덴",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 34.1,
        "speed": 145
      },
      {
        "type": "CUTT",
        "rate": 25.4,
        "speed": 136
      },
      {
        "type": "TWOS",
        "rate": 13.9,
        "speed": 144
      }
    ]
  },
  "51636": {
    "name": "다카하시",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48,
        "speed": 148
      },
      {
        "type": "SLID",
        "rate": 30.3,
        "speed": 136
      },
      {
        "type": "CHUP",
        "rate": 11.1,
        "speed": 129
      }
    ]
  },
  "51648": {
    "name": "이의리",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 58.5,
        "speed": 147
      },
      {
        "type": "SLID",
        "rate": 31.4,
        "speed": 135
      },
      {
        "type": "CHUP",
        "rate": 6.3,
        "speed": 133
      }
    ]
  },
  "51713": {
    "name": "김규연",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 45.6,
        "speed": 145
      },
      {
        "type": "FORK",
        "rate": 35.2,
        "speed": 131
      },
      {
        "type": "SLID",
        "rate": 17.5,
        "speed": 132
      }
    ]
  },
  "51715": {
    "name": "김기중",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.9,
        "speed": 139
      },
      {
        "type": "SLID",
        "rate": 28.1,
        "speed": 129
      },
      {
        "type": "CURV",
        "rate": 18.9,
        "speed": 114
      }
    ]
  },
  "51722": {
    "name": "카펜터",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 41.6,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 33.9,
        "speed": 131
      },
      {
        "type": "CHUP",
        "rate": 16,
        "speed": 131
      }
    ]
  },
  "51761": {
    "name": "배동현",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.6,
        "speed": 142
      },
      {
        "type": "SLID",
        "rate": 24.1,
        "speed": 135
      },
      {
        "type": "CHUP",
        "rate": 17.8,
        "speed": 121
      }
    ]
  },
  "51833": {
    "name": "가빌리오",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 49.9,
        "speed": 140
      },
      {
        "type": "SLID",
        "rate": 28,
        "speed": 134
      },
      {
        "type": "CURV",
        "rate": 12,
        "speed": 125
      }
    ]
  },
  "51867": {
    "name": "김건우",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 51.5,
        "speed": 144
      },
      {
        "type": "CHUP",
        "rate": 18.9,
        "speed": 129
      },
      {
        "type": "SLID",
        "rate": 15.5,
        "speed": 134
      }
    ]
  },
  "51948": {
    "name": "이용준",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.2,
        "speed": 142
      },
      {
        "type": "SLID",
        "rate": 29,
        "speed": 129
      },
      {
        "type": "FORK",
        "rate": 18.4,
        "speed": 125
      }
    ]
  },
  "51967": {
    "name": "파슨스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 36.5,
        "speed": 148
      },
      {
        "type": "SLID",
        "rate": 27.9,
        "speed": 137
      },
      {
        "type": "TWOS",
        "rate": 19.9,
        "speed": 147
      }
    ]
  },
  "52043": {
    "name": "벤자민",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "CUTT",
        "rate": 26.8,
        "speed": 135
      },
      {
        "type": "FAST",
        "rate": 19.4,
        "speed": 144
      },
      {
        "type": "SWEE",
        "rate": 15.6,
        "speed": 126
      }
    ]
  },
  "52234": {
    "name": "스탁",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 52.4,
        "speed": 152
      },
      {
        "type": "SLID",
        "rate": 34.2,
        "speed": 133
      },
      {
        "type": "CHUP",
        "rate": 9.3,
        "speed": 132
      }
    ]
  },
  "52257": {
    "name": "브랜든",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 37.5,
        "speed": 146
      },
      {
        "type": "CUTT",
        "rate": 29.4,
        "speed": 137
      },
      {
        "type": "SLID",
        "rate": 17,
        "speed": 129
      }
    ]
  },
  "52395": {
    "name": "윤석원",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 66.2,
        "speed": 138
      },
      {
        "type": "CURV",
        "rate": 15.1,
        "speed": 117
      },
      {
        "type": "SLID",
        "rate": 12.9,
        "speed": 126
      }
    ]
  },
  "52457": {
    "name": "수아레즈",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 28.3,
        "speed": 151
      },
      {
        "type": "TWOS",
        "rate": 22,
        "speed": 150
      },
      {
        "type": "SLID",
        "rate": 20.5,
        "speed": 135
      }
    ]
  },
  "52528": {
    "name": "반즈",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 33,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 32.7,
        "speed": 129
      },
      {
        "type": "CHUP",
        "rate": 23.5,
        "speed": 128
      }
    ]
  },
  "52530": {
    "name": "이민석",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 53.4,
        "speed": 149
      },
      {
        "type": "SLID",
        "rate": 21.5,
        "speed": 136
      },
      {
        "type": "FORK",
        "rate": 9.9,
        "speed": 136
      }
    ]
  },
  "52606": {
    "name": "파노니",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "CUTT",
        "rate": 45.5,
        "speed": 138
      },
      {
        "type": "FAST",
        "rate": 31.3,
        "speed": 141
      },
      {
        "type": "CURV",
        "rate": 14.3,
        "speed": 119
      }
    ]
  },
  "52637": {
    "name": "놀린",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.8,
        "speed": 142
      },
      {
        "type": "CURV",
        "rate": 16,
        "speed": 119
      },
      {
        "type": "SLID",
        "rate": 13.8,
        "speed": 129
      }
    ]
  },
  "52641": {
    "name": "황동하",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.9,
        "speed": 142
      },
      {
        "type": "SLID",
        "rate": 25.6,
        "speed": 129
      },
      {
        "type": "FORK",
        "rate": 19.4,
        "speed": 130
      }
    ]
  },
  "52701": {
    "name": "문동주",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 53,
        "speed": 148
      },
      {
        "type": "FORK",
        "rate": 20.5,
        "speed": 133
      },
      {
        "type": "SLID",
        "rate": 13.6,
        "speed": 136
      }
    ]
  },
  "52720": {
    "name": "페냐",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 39.9,
        "speed": 145
      },
      {
        "type": "CHUP",
        "rate": 31.1,
        "speed": 133
      },
      {
        "type": "CURV",
        "rate": 16.8,
        "speed": 129
      }
    ]
  },
  "52731": {
    "name": "박준영",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 49.1,
        "speed": 144
      },
      {
        "type": "FORK",
        "rate": 32.7,
        "speed": 133
      },
      {
        "type": "SLID",
        "rate": 13.6,
        "speed": 132
      }
    ]
  },
  "52809": {
    "name": "전영준",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 63.4,
        "speed": 142
      },
      {
        "type": "FORK",
        "rate": 18.3,
        "speed": 127
      },
      {
        "type": "SLID",
        "rate": 16.9,
        "speed": 128
      }
    ]
  },
  "52950": {
    "name": "더모디",
    "hitType": "좌투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46.8,
        "speed": 145
      },
      {
        "type": "CURV",
        "rate": 17.5,
        "speed": 118
      },
      {
        "type": "CHUP",
        "rate": 16.8,
        "speed": 131
      }
    ]
  },
  "52995": {
    "name": "김녹원",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 36.9,
        "speed": 146
      },
      {
        "type": "CHUP",
        "rate": 30.6,
        "speed": 134
      },
      {
        "type": "SLID",
        "rate": 21.6,
        "speed": 138
      }
    ]
  },
  "53259": {
    "name": "최준호",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 49,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 32.8,
        "speed": 134
      },
      {
        "type": "FORK",
        "rate": 18.3,
        "speed": 130
      }
    ]
  },
  "53262": {
    "name": "김유성",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 58.5,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 29.8,
        "speed": 136
      },
      {
        "type": "CURV",
        "rate": 9.1,
        "speed": 120
      }
    ]
  },
  "53375": {
    "name": "후라도",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 25.2,
        "speed": 144
      },
      {
        "type": "CHUP",
        "rate": 22.6,
        "speed": 134
      },
      {
        "type": "SLID",
        "rate": 19.4,
        "speed": 132
      }
    ]
  },
  "53455": {
    "name": "이호성",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.1,
        "speed": 140
      },
      {
        "type": "SLID",
        "rate": 28.6,
        "speed": 131
      },
      {
        "type": "CHUP",
        "rate": 16.6,
        "speed": 126
      }
    ]
  },
  "53546": {
    "name": "윌커슨",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 33.6,
        "speed": 144
      },
      {
        "type": "CUTT",
        "rate": 25.8,
        "speed": 139
      },
      {
        "type": "CHUP",
        "rate": 21.6,
        "speed": 134
      }
    ]
  },
  "53613": {
    "name": "윤영철",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 49.3,
        "speed": 138
      },
      {
        "type": "SLID",
        "rate": 18.5,
        "speed": 124
      },
      {
        "type": "CUTT",
        "rate": 16.1,
        "speed": 130
      }
    ]
  },
  "53615": {
    "name": "이도현",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 64.2,
        "speed": 142
      },
      {
        "type": "CHUP",
        "rate": 32.4,
        "speed": 131
      },
      {
        "type": "CURV",
        "rate": 3.5,
        "speed": 121
      }
    ]
  },
  "53665": {
    "name": "산체스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.8,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 15.2,
        "speed": 124
      },
      {
        "type": "CUTT",
        "rate": 13,
        "speed": 131
      }
    ]
  },
  "53714": {
    "name": "산체스",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.4,
        "speed": 148
      },
      {
        "type": "SLID",
        "rate": 21.4,
        "speed": 136
      },
      {
        "type": "CHUP",
        "rate": 15.3,
        "speed": 138
      }
    ]
  },
  "53825": {
    "name": "엘리아스",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 51.9,
        "speed": 149
      },
      {
        "type": "CHUP",
        "rate": 27.5,
        "speed": 134
      },
      {
        "type": "SLID",
        "rate": 20.6,
        "speed": 125
      }
    ]
  },
  "53892": {
    "name": "이로운",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 39.5,
        "speed": 147
      },
      {
        "type": "CHUP",
        "rate": 18.3,
        "speed": 126
      },
      {
        "type": "CURV",
        "rate": 14.7,
        "speed": 124
      }
    ]
  },
  "53898": {
    "name": "송영진",
    "hitType": "우투양타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 51,
        "speed": 143
      },
      {
        "type": "CURV",
        "rate": 22.3,
        "speed": 116
      },
      {
        "type": "SLID",
        "rate": 20.3,
        "speed": 134
      }
    ]
  },
  "53909": {
    "name": "태너",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.7,
        "speed": 140
      },
      {
        "type": "SLID",
        "rate": 32.9,
        "speed": 125
      },
      {
        "type": "CHUP",
        "rate": 14.6,
        "speed": 125
      }
    ]
  },
  "53913": {
    "name": "페디",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 34.7,
        "speed": 149
      },
      {
        "type": "CURV",
        "rate": 33.1,
        "speed": 131
      },
      {
        "type": "CUTT",
        "rate": 18.9,
        "speed": 142
      }
    ]
  },
  "53919": {
    "name": "신영우",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 57.9,
        "speed": 150
      },
      {
        "type": "SLID",
        "rate": 28.1,
        "speed": 135
      },
      {
        "type": "CURV",
        "rate": 8.4,
        "speed": 129
      }
    ]
  },
  "53927": {
    "name": "와이드너",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 35.6,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 23.5,
        "speed": 129
      },
      {
        "type": "CHUP",
        "rate": 20.7,
        "speed": 133
      }
    ]
  },
  "53973": {
    "name": "목지훈",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44.1,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 32.6,
        "speed": 131
      },
      {
        "type": "FORK",
        "rate": 17.2,
        "speed": 125
      }
    ]
  },
  "54063": {
    "name": "원상현",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.6,
        "speed": 144
      },
      {
        "type": "CHUP",
        "rate": 21.4,
        "speed": 126
      },
      {
        "type": "CURV",
        "rate": 18.2,
        "speed": 125
      }
    ]
  },
  "54119": {
    "name": "에르난데스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 53.7,
        "speed": 145
      },
      {
        "type": "CURV",
        "rate": 14.5,
        "speed": 119
      },
      {
        "type": "CHUP",
        "rate": 12.9,
        "speed": 134
      }
    ]
  },
  "54134": {
    "name": "엔스",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.5,
        "speed": 148
      },
      {
        "type": "CUTT",
        "rate": 21,
        "speed": 136
      },
      {
        "type": "CURV",
        "rate": 13.6,
        "speed": 120
      }
    ]
  },
  "54319": {
    "name": "김윤하",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 52.3,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 21,
        "speed": 134
      },
      {
        "type": "CURV",
        "rate": 16,
        "speed": 119
      }
    ]
  },
  "54354": {
    "name": "헤이수스",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 52.2,
        "speed": 147
      },
      {
        "type": "SLID",
        "rate": 19.2,
        "speed": 133
      },
      {
        "type": "CHUP",
        "rate": 14.1,
        "speed": 135
      }
    ]
  },
  "54362": {
    "name": "전준표",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 68.6,
        "speed": 149
      },
      {
        "type": "CHUP",
        "rate": 17.9,
        "speed": 130
      },
      {
        "type": "SLID",
        "rate": 5.8,
        "speed": 133
      }
    ]
  },
  "54368": {
    "name": "김연주",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 55.9,
        "speed": 139
      },
      {
        "type": "SLID",
        "rate": 26,
        "speed": 125
      },
      {
        "type": "CHUP",
        "rate": 11.7,
        "speed": 126
      }
    ]
  },
  "54404": {
    "name": "육선엽",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46,
        "speed": 144
      },
      {
        "type": "CHUP",
        "rate": 18,
        "speed": 132
      },
      {
        "type": "CUTT",
        "rate": 15.7,
        "speed": 135
      }
    ]
  },
  "54443": {
    "name": "레예스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "SLID",
        "rate": 33.8,
        "speed": 124
      },
      {
        "type": "FAST",
        "rate": 25,
        "speed": 145
      },
      {
        "type": "CHUP",
        "rate": 20.2,
        "speed": 132
      }
    ]
  },
  "54452": {
    "name": "코너",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.9,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 38.2,
        "speed": 132
      },
      {
        "type": "CHUP",
        "rate": 11.3,
        "speed": 126
      }
    ]
  },
  "54640": {
    "name": "네일",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 33,
        "speed": 145
      },
      {
        "type": "SWEE",
        "rate": 30.8,
        "speed": 131
      },
      {
        "type": "CUTT",
        "rate": 20.3,
        "speed": 140
      }
    ]
  },
  "54666": {
    "name": "라우어",
    "hitType": "좌투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 49.7,
        "speed": 147
      },
      {
        "type": "CUTT",
        "rate": 25,
        "speed": 138
      },
      {
        "type": "CURV",
        "rate": 11.5,
        "speed": 122
      }
    ]
  },
  "54729": {
    "name": "황준서",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44.9,
        "speed": 142
      },
      {
        "type": "FORK",
        "rate": 33.5,
        "speed": 124
      },
      {
        "type": "CURV",
        "rate": 15.8,
        "speed": 108
      }
    ]
  },
  "54755": {
    "name": "와이스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46.6,
        "speed": 149
      },
      {
        "type": "SLID",
        "rate": 24.9,
        "speed": 133
      },
      {
        "type": "CURV",
        "rate": 12.2,
        "speed": 127
      }
    ]
  },
  "54833": {
    "name": "앤더슨",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 51.7,
        "speed": 152
      },
      {
        "type": "CURV",
        "rate": 21,
        "speed": 127
      },
      {
        "type": "CHUP",
        "rate": 19.8,
        "speed": 142
      }
    ]
  },
  "54843": {
    "name": "시라카와",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 45.6,
        "speed": 145
      },
      {
        "type": "FORK",
        "rate": 21.3,
        "speed": 134
      },
      {
        "type": "SLID",
        "rate": 19.3,
        "speed": 129
      }
    ]
  },
  "54904": {
    "name": "손주환",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 62.1,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 37.9,
        "speed": 128
      }
    ]
  },
  "54906": {
    "name": "원종해",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 53.3,
        "speed": 140
      },
      {
        "type": "CHUP",
        "rate": 40,
        "speed": 123
      },
      {
        "type": "CURV",
        "rate": 3.3,
        "speed": 117
      }
    ]
  },
  "54920": {
    "name": "카스타노",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "SLID",
        "rate": 31.3,
        "speed": 131
      },
      {
        "type": "TWOS",
        "rate": 29.2,
        "speed": 143
      },
      {
        "type": "FAST",
        "rate": 18.3,
        "speed": 144
      }
    ]
  },
  "54930": {
    "name": "하트",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 29.3,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 22.4,
        "speed": 129
      },
      {
        "type": "TWOS",
        "rate": 18.4,
        "speed": 144
      }
    ]
  },
  "55121": {
    "name": "박시원",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 55.4,
        "speed": 147
      },
      {
        "type": "SLID",
        "rate": 27.6,
        "speed": 136
      },
      {
        "type": "CURV",
        "rate": 12.2,
        "speed": 124
      }
    ]
  },
  "55130": {
    "name": "톨허스트",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44.1,
        "speed": 148
      },
      {
        "type": "CUTT",
        "rate": 24,
        "speed": 137
      },
      {
        "type": "CURV",
        "rate": 16.1,
        "speed": 125
      }
    ]
  },
  "55138": {
    "name": "코엔 윈",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.1,
        "speed": 142
      },
      {
        "type": "FORK",
        "rate": 31.6,
        "speed": 134
      },
      {
        "type": "CURV",
        "rate": 19.4,
        "speed": 123
      }
    ]
  },
  "55146": {
    "name": "치리노스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 43.5,
        "speed": 145
      },
      {
        "type": "FORK",
        "rate": 27.2,
        "speed": 134
      },
      {
        "type": "SWEE",
        "rate": 18.9,
        "speed": 130
      }
    ]
  },
  "55239": {
    "name": "잭로그",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 37.6,
        "speed": 142
      },
      {
        "type": "SWEE",
        "rate": 26.7,
        "speed": 122
      },
      {
        "type": "CUTT",
        "rate": 18.1,
        "speed": 136
      }
    ]
  },
  "55257": {
    "name": "콜어빈",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 37.5,
        "speed": 145
      },
      {
        "type": "TWOS",
        "rate": 16,
        "speed": 144
      },
      {
        "type": "CURV",
        "rate": 14.6,
        "speed": 124
      }
    ]
  },
  "55268": {
    "name": "최민석",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 47,
        "speed": 143
      },
      {
        "type": "CUTT",
        "rate": 27.7,
        "speed": 139
      },
      {
        "type": "SWEE",
        "rate": 11.7,
        "speed": 127
      }
    ]
  },
  "55322": {
    "name": "로젠버그",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 51.2,
        "speed": 140
      },
      {
        "type": "CHUP",
        "rate": 25.2,
        "speed": 123
      },
      {
        "type": "SLID",
        "rate": 20.3,
        "speed": 129
      }
    ]
  },
  "55348": {
    "name": "웰스",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.4,
        "speed": 143
      },
      {
        "type": "CHUP",
        "rate": 24.9,
        "speed": 133
      },
      {
        "type": "CURV",
        "rate": 15.2,
        "speed": 122
      }
    ]
  },
  "55394": {
    "name": "박정훈",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 84.2,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 10.2,
        "speed": 132
      },
      {
        "type": "CURV",
        "rate": 5,
        "speed": 116
      }
    ]
  },
  "55460": {
    "name": "가라비토",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 38.6,
        "speed": 149
      },
      {
        "type": "TWOS",
        "rate": 16.5,
        "speed": 147
      },
      {
        "type": "SLID",
        "rate": 13.5,
        "speed": 136
      }
    ]
  },
  "55507": {
    "name": "김태균",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46.7,
        "speed": 146
      },
      {
        "type": "FORK",
        "rate": 28,
        "speed": 136
      },
      {
        "type": "SLID",
        "rate": 20,
        "speed": 132
      }
    ]
  },
  "55536": {
    "name": "데이비슨",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 37.9,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 35.3,
        "speed": 135
      },
      {
        "type": "FORK",
        "rate": 12.2,
        "speed": 131
      }
    ]
  },
  "55610": {
    "name": "김태형",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46.5,
        "speed": 147
      },
      {
        "type": "SLID",
        "rate": 20.7,
        "speed": 137
      },
      {
        "type": "SWEE",
        "rate": 17.6,
        "speed": 127
      }
    ]
  },
  "55633": {
    "name": "올러",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 45.2,
        "speed": 149
      },
      {
        "type": "SLID",
        "rate": 29.8,
        "speed": 133
      },
      {
        "type": "CHUP",
        "rate": 11.2,
        "speed": 137
      }
    ]
  },
  "55730": {
    "name": "폰세",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44,
        "speed": 151
      },
      {
        "type": "CHUP",
        "rate": 17.3,
        "speed": 139
      },
      {
        "type": "CURV",
        "rate": 16.6,
        "speed": 129
      }
    ]
  },
  "55743": {
    "name": "정우주",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 78.4,
        "speed": 149
      },
      {
        "type": "SLID",
        "rate": 10.4,
        "speed": 135
      },
      {
        "type": "CURV",
        "rate": 7.1,
        "speed": 124
      }
    ]
  },
  "55855": {
    "name": "화이트",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46.2,
        "speed": 149
      },
      {
        "type": "CURV",
        "rate": 18.9,
        "speed": 127
      },
      {
        "type": "CUTT",
        "rate": 10.6,
        "speed": 143
      }
    ]
  },
  "55903": {
    "name": "라일리",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 35.9,
        "speed": 148
      },
      {
        "type": "SLID",
        "rate": 24.3,
        "speed": 136
      },
      {
        "type": "FORK",
        "rate": 22.5,
        "speed": 133
      }
    ]
  },
  "55912": {
    "name": "로건",
    "hitType": "좌투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46.4,
        "speed": 147
      },
      {
        "type": "CUTT",
        "rate": 19.2,
        "speed": 139
      },
      {
        "type": "CHUP",
        "rate": 14.5,
        "speed": 135
      }
    ]
  },
  "56002": {
    "name": "대니엘",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 25.8,
        "speed": 145
      },
      {
        "type": "TWOS",
        "rate": 24.4,
        "speed": 145
      },
      {
        "type": "CHUP",
        "rate": 21.5,
        "speed": 136
      }
    ]
  },
  "56032": {
    "name": "사우어",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 26.1,
        "speed": 147
      },
      {
        "type": "TWOS",
        "rate": 23.7,
        "speed": 147
      },
      {
        "type": "CURV",
        "rate": 14.8,
        "speed": 125
      }
    ]
  },
  "56036": {
    "name": "보쉴리",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 42.6,
        "speed": 144
      },
      {
        "type": "SWEE",
        "rate": 20.1,
        "speed": 130
      },
      {
        "type": "CHUP",
        "rate": 18.6,
        "speed": 133
      }
    ]
  },
  "56103": {
    "name": "카라스코",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "CUTT",
        "rate": 25.4,
        "speed": 142
      },
      {
        "type": "FORK",
        "rate": 19.3,
        "speed": 136
      },
      {
        "type": "TWOS",
        "rate": 19.3,
        "speed": 143
      }
    ]
  },
  "56318": {
    "name": "박준현",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 55.9,
        "speed": 151
      },
      {
        "type": "SLID",
        "rate": 34.5,
        "speed": 139
      },
      {
        "type": "CURV",
        "rate": 9.1,
        "speed": 125
      }
    ]
  },
  "56334": {
    "name": "와일스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 33.1,
        "speed": 141
      },
      {
        "type": "CHUP",
        "rate": 28.7,
        "speed": 126
      },
      {
        "type": "SLID",
        "rate": 25.8,
        "speed": 130
      }
    ]
  },
  "56459": {
    "name": "페덱",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 35.5,
        "speed": 148
      },
      {
        "type": "CHUP",
        "rate": 21,
        "speed": 134
      },
      {
        "type": "CUTT",
        "rate": 19.2,
        "speed": 140
      }
    ]
  },
  "56460": {
    "name": "장찬희",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.5,
        "speed": 142
      },
      {
        "type": "FORK",
        "rate": 25.9,
        "speed": 129
      },
      {
        "type": "SLID",
        "rate": 20.9,
        "speed": 131
      }
    ]
  },
  "56464": {
    "name": "오러클린",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 40.9,
        "speed": 143
      },
      {
        "type": "CHUP",
        "rate": 21,
        "speed": 131
      },
      {
        "type": "SWEE",
        "rate": 10.7,
        "speed": 126
      }
    ]
  },
  "56474": {
    "name": "사토시",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 47.2,
        "speed": 149
      },
      {
        "type": "SLID",
        "rate": 21.3,
        "speed": 134
      },
      {
        "type": "CHUP",
        "rate": 14.2,
        "speed": 138
      }
    ]
  },
  "56523": {
    "name": "비슬리",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 32.6,
        "speed": 150
      },
      {
        "type": "SWEE",
        "rate": 32.4,
        "speed": 133
      },
      {
        "type": "CUTT",
        "rate": 19.3,
        "speed": 143
      }
    ]
  },
  "56531": {
    "name": "로드리게스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.3,
        "speed": 151
      },
      {
        "type": "SWEE",
        "rate": 21.8,
        "speed": 133
      },
      {
        "type": "CUTT",
        "rate": 16.8,
        "speed": 142
      }
    ]
  },
  "56540": {
    "name": "김한결",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 56.4,
        "speed": 146
      },
      {
        "type": "FORK",
        "rate": 29.1,
        "speed": 135
      },
      {
        "type": "CURV",
        "rate": 10.5,
        "speed": 120
      }
    ]
  },
  "56709": {
    "name": "박준영",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 50.1,
        "speed": 138
      },
      {
        "type": "SLID",
        "rate": 23.9,
        "speed": 129
      },
      {
        "type": "CHUP",
        "rate": 16.5,
        "speed": 122
      }
    ]
  },
  "56712": {
    "name": "에르난데스",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 52.8,
        "speed": 146
      },
      {
        "type": "SLID",
        "rate": 34.3,
        "speed": 134
      },
      {
        "type": "CHUP",
        "rate": 10.8,
        "speed": 133
      }
    ]
  },
  "56719": {
    "name": "왕옌청",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.7,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 24.1,
        "speed": 125
      },
      {
        "type": "TWOS",
        "rate": 23,
        "speed": 143
      }
    ]
  },
  "56724": {
    "name": "화이트",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.6,
        "speed": 148
      },
      {
        "type": "SWEE",
        "rate": 17.5,
        "speed": 130
      },
      {
        "type": "CURV",
        "rate": 11.6,
        "speed": 123
      }
    ]
  },
  "56769": {
    "name": "강건우",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 54.1,
        "speed": 142
      },
      {
        "type": "SLID",
        "rate": 34.9,
        "speed": 125
      },
      {
        "type": "CHUP",
        "rate": 5.9,
        "speed": 127
      }
    ]
  },
  "56800": {
    "name": "긴지로",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 56.4,
        "speed": 147
      },
      {
        "type": "CUTT",
        "rate": 14.9,
        "speed": 140
      },
      {
        "type": "SLID",
        "rate": 14.2,
        "speed": 128
      }
    ]
  },
  "56801": {
    "name": "아빌라",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 38.8,
        "speed": 151
      },
      {
        "type": "CUTT",
        "rate": 23.7,
        "speed": 147
      },
      {
        "type": "CHUP",
        "rate": 16.6,
        "speed": 136
      }
    ]
  },
  "56823": {
    "name": "타케다",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.1,
        "speed": 141
      },
      {
        "type": "CURV",
        "rate": 20.8,
        "speed": 113
      },
      {
        "type": "SLID",
        "rate": 12.5,
        "speed": 128
      }
    ]
  },
  "56840": {
    "name": "김민준",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 54.6,
        "speed": 144
      },
      {
        "type": "FORK",
        "rate": 24.1,
        "speed": 130
      },
      {
        "type": "SLID",
        "rate": 13.1,
        "speed": 132
      }
    ]
  },
  "56841": {
    "name": "베니지아노",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 35,
        "speed": 147
      },
      {
        "type": "SWEE",
        "rate": 27,
        "speed": 128
      },
      {
        "type": "TWOS",
        "rate": 13.6,
        "speed": 146
      }
    ]
  },
  "56855": {
    "name": "해치",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "CUTT",
        "rate": 27,
        "speed": 141
      },
      {
        "type": "SWEE",
        "rate": 22.2,
        "speed": 129
      },
      {
        "type": "FAST",
        "rate": 18.5,
        "speed": 147
      }
    ]
  },
  "56911": {
    "name": "토다",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 35.7,
        "speed": 145
      },
      {
        "type": "CUTT",
        "rate": 20.2,
        "speed": 138
      },
      {
        "type": "FORK",
        "rate": 20.2,
        "speed": 132
      }
    ]
  },
  "56928": {
    "name": "버하겐",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "SWEE",
        "rate": 29.1,
        "speed": 130
      },
      {
        "type": "TWOS",
        "rate": 21.5,
        "speed": 146
      },
      {
        "type": "FORK",
        "rate": 21.2,
        "speed": 136
      }
    ]
  },
  "56939": {
    "name": "클레빈저",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.4,
        "speed": 147
      },
      {
        "type": "CHUP",
        "rate": 25.4,
        "speed": 133
      },
      {
        "type": "SLID",
        "rate": 18.6,
        "speed": 134
      }
    ]
  },
  "56966": {
    "name": "테일러",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 30.6,
        "speed": 145
      },
      {
        "type": "SWEE",
        "rate": 24.6,
        "speed": 133
      },
      {
        "type": "TWOS",
        "rate": 17,
        "speed": 144
      }
    ]
  },
  "60263": {
    "name": "이재학",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 47.4,
        "speed": 140
      },
      {
        "type": "CHUP",
        "rate": 43.6,
        "speed": 123
      },
      {
        "type": "CUTT",
        "rate": 9,
        "speed": 127
      }
    ]
  },
  "60768": {
    "name": "이태양",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.5,
        "speed": 139
      },
      {
        "type": "FORK",
        "rate": 31.2,
        "speed": 126
      },
      {
        "type": "SLID",
        "rate": 18,
        "speed": 131
      }
    ]
  },
  "60841": {
    "name": "박종훈",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 67.2,
        "speed": 130
      },
      {
        "type": "CURV",
        "rate": 23.7,
        "speed": 119
      },
      {
        "type": "FAST",
        "rate": 6.1,
        "speed": 133
      }
    ]
  },
  "61101": {
    "name": "임찬규",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "CHUP",
        "rate": 31.7,
        "speed": 124
      },
      {
        "type": "FAST",
        "rate": 29.2,
        "speed": 139
      },
      {
        "type": "CURV",
        "rate": 27.6,
        "speed": 111
      }
    ]
  },
  "61365": {
    "name": "김대우",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "CURV",
        "rate": 37.1,
        "speed": 120
      },
      {
        "type": "TWOS",
        "rate": 26.1,
        "speed": 130
      },
      {
        "type": "FAST",
        "rate": 19.9,
        "speed": 131
      }
    ]
  },
  "61666": {
    "name": "한승혁",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 37.8,
        "speed": 147
      },
      {
        "type": "SLID",
        "rate": 21.5,
        "speed": 137
      },
      {
        "type": "FORK",
        "rate": 16.7,
        "speed": 137
      }
    ]
  },
  "62363": {
    "name": "한현희",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 52.4,
        "speed": 143
      },
      {
        "type": "CURV",
        "rate": 37.1,
        "speed": 126
      },
      {
        "type": "FORK",
        "rate": 5.1,
        "speed": 130
      }
    ]
  },
  "62754": {
    "name": "임기영",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "CHUP",
        "rate": 37.8,
        "speed": 124
      },
      {
        "type": "FAST",
        "rate": 32.5,
        "speed": 137
      },
      {
        "type": "SLID",
        "rate": 15.8,
        "speed": 128
      }
    ]
  },
  "62869": {
    "name": "문승원",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 39.5,
        "speed": 144
      },
      {
        "type": "SLID",
        "rate": 35.9,
        "speed": 135
      },
      {
        "type": "CHUP",
        "rate": 7.7,
        "speed": 128
      }
    ]
  },
  "63145": {
    "name": "배재준",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 32.9,
        "speed": 142
      },
      {
        "type": "SLID",
        "rate": 27.6,
        "speed": 130
      },
      {
        "type": "TWOS",
        "rate": 15.7,
        "speed": 138
      }
    ]
  },
  "63292": {
    "name": "박종기",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 53.7,
        "speed": 141
      },
      {
        "type": "SLID",
        "rate": 21,
        "speed": 131
      },
      {
        "type": "CURV",
        "rate": 12.4,
        "speed": 111
      }
    ]
  },
  "63950": {
    "name": "장현식",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "SLID",
        "rate": 42.8,
        "speed": 131
      },
      {
        "type": "FAST",
        "rate": 42.1,
        "speed": 145
      },
      {
        "type": "FORK",
        "rate": 7.9,
        "speed": 132
      }
    ]
  },
  "64001": {
    "name": "고영표",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "CHUP",
        "rate": 41.8,
        "speed": 119
      },
      {
        "type": "TWOS",
        "rate": 35,
        "speed": 135
      },
      {
        "type": "SWEE",
        "rate": 12.3,
        "speed": 118
      }
    ]
  },
  "64017": {
    "name": "심재민",
    "hitType": "좌투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44.3,
        "speed": 139
      },
      {
        "type": "CURV",
        "rate": 21.3,
        "speed": 117
      },
      {
        "type": "SLID",
        "rate": 20.4,
        "speed": 127
      }
    ]
  },
  "64021": {
    "name": "박세웅",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 35.5,
        "speed": 146
      },
      {
        "type": "SLID",
        "rate": 22.2,
        "speed": 136
      },
      {
        "type": "FORK",
        "rate": 17.1,
        "speed": 133
      }
    ]
  },
  "64350": {
    "name": "하영민",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 31.3,
        "speed": 144
      },
      {
        "type": "FORK",
        "rate": 28,
        "speed": 132
      },
      {
        "type": "SWEE",
        "rate": 17.9,
        "speed": 124
      }
    ]
  },
  "64565": {
    "name": "이인복",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 46.3,
        "speed": 141
      },
      {
        "type": "FORK",
        "rate": 29,
        "speed": 130
      },
      {
        "type": "SLID",
        "rate": 14.5,
        "speed": 129
      }
    ]
  },
  "64768": {
    "name": "조이현",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 35.2,
        "speed": 137
      },
      {
        "type": "FORK",
        "rate": 31.1,
        "speed": 127
      },
      {
        "type": "SLID",
        "rate": 16,
        "speed": 126
      }
    ]
  },
  "65056": {
    "name": "엄상백",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "CHUP",
        "rate": 36.1,
        "speed": 129
      },
      {
        "type": "FAST",
        "rate": 35.8,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 15.5,
        "speed": 133
      }
    ]
  },
  "65117": {
    "name": "이상규",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 34.4,
        "speed": 144
      },
      {
        "type": "CUTT",
        "rate": 32.7,
        "speed": 137
      },
      {
        "type": "SWEE",
        "rate": 22.1,
        "speed": 126
      }
    ]
  },
  "65320": {
    "name": "최원태",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 39.5,
        "speed": 145
      },
      {
        "type": "CHUP",
        "rate": 23.4,
        "speed": 127
      },
      {
        "type": "CUTT",
        "rate": 19,
        "speed": 136
      }
    ]
  },
  "65516": {
    "name": "배제성",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 53.2,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 38.2,
        "speed": 133
      },
      {
        "type": "FORK",
        "rate": 6.1,
        "speed": 134
      }
    ]
  },
  "65616": {
    "name": "이민우",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.5,
        "speed": 142
      },
      {
        "type": "SLID",
        "rate": 30.2,
        "speed": 137
      },
      {
        "type": "CURV",
        "rate": 12.1,
        "speed": 120
      }
    ]
  },
  "65764": {
    "name": "김민우",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46.4,
        "speed": 141
      },
      {
        "type": "FORK",
        "rate": 28.6,
        "speed": 131
      },
      {
        "type": "CURV",
        "rate": 17,
        "speed": 114
      }
    ]
  },
  "65933": {
    "name": "구창모",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 47.1,
        "speed": 142
      },
      {
        "type": "SLID",
        "rate": 29.9,
        "speed": 130
      },
      {
        "type": "FORK",
        "rate": 17.4,
        "speed": 131
      }
    ]
  },
  "66018": {
    "name": "김선기",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 49.7,
        "speed": 141
      },
      {
        "type": "SLID",
        "rate": 35.3,
        "speed": 129
      },
      {
        "type": "CURV",
        "rate": 9.6,
        "speed": 119
      }
    ]
  },
  "66920": {
    "name": "최성영",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 58.3,
        "speed": 138
      },
      {
        "type": "SLID",
        "rate": 25,
        "speed": 126
      },
      {
        "type": "FORK",
        "rate": 16.7,
        "speed": 122
      }
    ]
  },
  "67116": {
    "name": "오석주",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 53.9,
        "speed": 137
      },
      {
        "type": "CURV",
        "rate": 32.8,
        "speed": 109
      },
      {
        "type": "FORK",
        "rate": 13.3,
        "speed": 123
      }
    ]
  },
  "67143": {
    "name": "손주영",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 52.3,
        "speed": 145
      },
      {
        "type": "CURV",
        "rate": 22.7,
        "speed": 120
      },
      {
        "type": "SLID",
        "rate": 12.1,
        "speed": 133
      }
    ]
  },
  "67263": {
    "name": "최원준",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 41.1,
        "speed": 140
      },
      {
        "type": "SLID",
        "rate": 28.9,
        "speed": 131
      },
      {
        "type": "FORK",
        "rate": 24,
        "speed": 130
      }
    ]
  },
  "67419": {
    "name": "문용익",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 81.8,
        "speed": 148
      },
      {
        "type": "FORK",
        "rate": 18.2,
        "speed": 133
      }
    ]
  },
  "67539": {
    "name": "나균안",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 33.4,
        "speed": 143
      },
      {
        "type": "FORK",
        "rate": 31.1,
        "speed": 131
      },
      {
        "type": "CUTT",
        "rate": 14.5,
        "speed": 138
      }
    ]
  },
  "68130": {
    "name": "김영준",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 33.3,
        "speed": 140
      },
      {
        "type": "SLID",
        "rate": 29.9,
        "speed": 130
      },
      {
        "type": "CHUP",
        "rate": 20.7,
        "speed": 130
      }
    ]
  },
  "68220": {
    "name": "곽빈",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43.2,
        "speed": 152
      },
      {
        "type": "CUTT",
        "rate": 17.5,
        "speed": 146
      },
      {
        "type": "SLID",
        "rate": 14.1,
        "speed": 136
      }
    ]
  },
  "68341": {
    "name": "안우진",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.5,
        "speed": 152
      },
      {
        "type": "SLID",
        "rate": 26.9,
        "speed": 141
      },
      {
        "type": "CURV",
        "rate": 18.8,
        "speed": 127
      }
    ]
  },
  "68403": {
    "name": "김윤수",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 63.7,
        "speed": 150
      },
      {
        "type": "SLID",
        "rate": 24.6,
        "speed": 138
      },
      {
        "type": "CURV",
        "rate": 9.5,
        "speed": 127
      }
    ]
  },
  "68415": {
    "name": "양창섭",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 27.6,
        "speed": 145
      },
      {
        "type": "SLID",
        "rate": 23.8,
        "speed": 130
      },
      {
        "type": "TWOS",
        "rate": 21.4,
        "speed": 142
      }
    ]
  },
  "68419": {
    "name": "최채흥",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.9,
        "speed": 138
      },
      {
        "type": "SLID",
        "rate": 39,
        "speed": 129
      },
      {
        "type": "CHUP",
        "rate": 12.7,
        "speed": 123
      }
    ]
  },
  "68529": {
    "name": "이승헌",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 59.3,
        "speed": 142
      },
      {
        "type": "CHUP",
        "rate": 20.4,
        "speed": 127
      },
      {
        "type": "SLID",
        "rate": 17.5,
        "speed": 127
      }
    ]
  },
  "68619": {
    "name": "윤중현",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44,
        "speed": 138
      },
      {
        "type": "CURV",
        "rate": 27.8,
        "speed": 116
      },
      {
        "type": "CHUP",
        "rate": 20.8,
        "speed": 125
      }
    ]
  },
  "68856": {
    "name": "최민준",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 31.7,
        "speed": 140
      },
      {
        "type": "CURV",
        "rate": 19.5,
        "speed": 119
      },
      {
        "type": "CUTT",
        "rate": 15,
        "speed": 136
      }
    ]
  },
  "68902": {
    "name": "신민혁",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "CHUP",
        "rate": 36.2,
        "speed": 119
      },
      {
        "type": "CUTT",
        "rate": 34.4,
        "speed": 131
      },
      {
        "type": "FAST",
        "rate": 21.9,
        "speed": 136
      }
    ]
  },
  "68928": {
    "name": "김시훈",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 39.1,
        "speed": 140
      },
      {
        "type": "FORK",
        "rate": 22.9,
        "speed": 130
      },
      {
        "type": "CURV",
        "rate": 20.7,
        "speed": 115
      }
    ]
  },
  "69032": {
    "name": "쿠에바스",
    "hitType": "우투양타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 31.2,
        "speed": 146
      },
      {
        "type": "CUTT",
        "rate": 23.4,
        "speed": 138
      },
      {
        "type": "SLID",
        "rate": 19.5,
        "speed": 128
      }
    ]
  },
  "69045": {
    "name": "알칸타라",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 55.3,
        "speed": 149
      },
      {
        "type": "FORK",
        "rate": 32,
        "speed": 134
      },
      {
        "type": "SLID",
        "rate": 12.8,
        "speed": 137
      }
    ]
  },
  "69103": {
    "name": "켈리",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 29.7,
        "speed": 142
      },
      {
        "type": "CURV",
        "rate": 26.2,
        "speed": 125
      },
      {
        "type": "SLID",
        "rate": 12.9,
        "speed": 133
      }
    ]
  },
  "69108": {
    "name": "이지강",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 48.1,
        "speed": 143
      },
      {
        "type": "CHUP",
        "rate": 18.9,
        "speed": 129
      },
      {
        "type": "SLID",
        "rate": 17.2,
        "speed": 132
      }
    ]
  },
  "69113": {
    "name": "임준형",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.1,
        "speed": 141
      },
      {
        "type": "CURV",
        "rate": 21.1,
        "speed": 117
      },
      {
        "type": "SLID",
        "rate": 20,
        "speed": 135
      }
    ]
  },
  "69134": {
    "name": "이정용",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 47.1,
        "speed": 142
      },
      {
        "type": "FORK",
        "rate": 22.7,
        "speed": 130
      },
      {
        "type": "SLID",
        "rate": 18.6,
        "speed": 131
      }
    ]
  },
  "69343": {
    "name": "요키시",
    "hitType": "좌투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 52.8,
        "speed": 143
      },
      {
        "type": "CURV",
        "rate": 24.8,
        "speed": 125
      },
      {
        "type": "CHUP",
        "rate": 17,
        "speed": 132
      }
    ]
  },
  "69360": {
    "name": "조영건",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 55.8,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 18,
        "speed": 133
      },
      {
        "type": "FORK",
        "rate": 17.7,
        "speed": 130
      }
    ]
  },
  "69367": {
    "name": "김인범",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 49.8,
        "speed": 136
      },
      {
        "type": "SLID",
        "rate": 30.4,
        "speed": 123
      },
      {
        "type": "FORK",
        "rate": 9.8,
        "speed": 124
      }
    ]
  },
  "69446": {
    "name": "원태인",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 38.5,
        "speed": 145
      },
      {
        "type": "CHUP",
        "rate": 24.3,
        "speed": 128
      },
      {
        "type": "SLID",
        "rate": 16.6,
        "speed": 131
      }
    ]
  },
  "69539": {
    "name": "서준원",
    "hitType": "우언우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 36.7,
        "speed": 137
      },
      {
        "type": "FAST",
        "rate": 27.1,
        "speed": 143
      },
      {
        "type": "SLID",
        "rate": 14.6,
        "speed": 125
      }
    ]
  },
  "69745": {
    "name": "김도현",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 28.1,
        "speed": 144
      },
      {
        "type": "CURV",
        "rate": 25.6,
        "speed": 127
      },
      {
        "type": "TWOS",
        "rate": 16.8,
        "speed": 143
      }
    ]
  },
  "69940": {
    "name": "루친스키",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 34.9,
        "speed": 149
      },
      {
        "type": "CUTT",
        "rate": 25.8,
        "speed": 141
      },
      {
        "type": "TWOS",
        "rate": 18.1,
        "speed": 148
      }
    ]
  },
  "69962": {
    "name": "송명기",
    "hitType": "우투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 49.7,
        "speed": 144
      },
      {
        "type": "SWEE",
        "rate": 30.6,
        "speed": 123
      },
      {
        "type": "FORK",
        "rate": 13.3,
        "speed": 134
      }
    ]
  },
  "74513": {
    "name": "장원준",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 39.7,
        "speed": 136
      },
      {
        "type": "SLID",
        "rate": 33,
        "speed": 127
      },
      {
        "type": "CHUP",
        "rate": 18,
        "speed": 126
      }
    ]
  },
  "76225": {
    "name": "김건국",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 43,
        "speed": 143
      },
      {
        "type": "CUTT",
        "rate": 38.8,
        "speed": 136
      },
      {
        "type": "FORK",
        "rate": 10.3,
        "speed": 132
      }
    ]
  },
  "76715": {
    "name": "류현진",
    "hitType": "좌투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 44.9,
        "speed": 141
      },
      {
        "type": "CHUP",
        "rate": 22.4,
        "speed": 126
      },
      {
        "type": "CUTT",
        "rate": 13.9,
        "speed": 131
      }
    ]
  },
  "77211": {
    "name": "이용찬",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FORK",
        "rate": 48.4,
        "speed": 130
      },
      {
        "type": "FAST",
        "rate": 38.8,
        "speed": 144
      },
      {
        "type": "CURV",
        "rate": 11.7,
        "speed": 123
      }
    ]
  },
  "77446": {
    "name": "백정현",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 31.8,
        "speed": 133
      },
      {
        "type": "SLID",
        "rate": 25,
        "speed": 128
      },
      {
        "type": "FAST",
        "rate": 17.8,
        "speed": 135
      }
    ]
  },
  "77637": {
    "name": "양현종",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 40.6,
        "speed": 138
      },
      {
        "type": "SLID",
        "rate": 26.9,
        "speed": 130
      },
      {
        "type": "CHUP",
        "rate": 26.7,
        "speed": 127
      }
    ]
  },
  "77829": {
    "name": "김광현",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "SLID",
        "rate": 37.6,
        "speed": 133
      },
      {
        "type": "FAST",
        "rate": 30.1,
        "speed": 143
      },
      {
        "type": "CHUP",
        "rate": 16.6,
        "speed": 130
      }
    ]
  },
  "78148": {
    "name": "정찬헌",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "TWOS",
        "rate": 25,
        "speed": 137
      },
      {
        "type": "CURV",
        "rate": 23.8,
        "speed": 118
      },
      {
        "type": "FORK",
        "rate": 23.4,
        "speed": 128
      }
    ]
  },
  "79229": {
    "name": "유희관",
    "hitType": "좌투좌타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 42.5,
        "speed": 128
      },
      {
        "type": "CHUP",
        "rate": 28.4,
        "speed": 121
      },
      {
        "type": "SLID",
        "rate": 17.8,
        "speed": 122
      }
    ]
  },
  "79764": {
    "name": "장민재",
    "hitType": "우투우타",
    "kinds": [
      {
        "type": "FAST",
        "rate": 46.1,
        "speed": 135
      },
      {
        "type": "FORK",
        "rate": 36.7,
        "speed": 124
      },
      {
        "type": "SLID",
        "rate": 11.6,
        "speed": 124
      }
    ]
  }
};

export function classifyArsenalStyle(
  pitches: PitcherPitchItem[],
  maxSpeed: number,
  fastballShare: number,
): string {
  const primary = pitches[0];
  if (!primary) return "다구종 투수";
  if (maxSpeed >= 150 && fastballShare >= 50) return "파워 파이어볼러 (고구속 패스트볼 중심)";
  if (primary.type === "CHUP" || primary.type === "FORK") return "오프스피드 결정구형 (체인지업·포크 중심)";
  if (primary.type === "TWOS" || pitches.some((p) => p.type === "TWOS" && p.rate >= 30))
    return "싱킹 패스트볼·땅볼 유도형 (투심 중심)";
  if (pitches.some((p) => p.type === "SWEE" && p.rate >= 20))
    return "수평 무브먼트 스위퍼 조합형";
  if (pitches.length >= 4 && primary.rate < 45) return "다구종 완급조절 커맨드형";
  return "정통 패스트볼·브레이킹 조합형";
}

function buildReport(playerId: string, entry: RawRepertoireEntry): PitcherScoutingReport {
  const pitches: PitcherPitchItem[] = entry.kinds.map((k) => ({
    type: k.type,
    label: PITCH_CODE_LABEL[k.type] ?? k.type,
    category: PITCH_CODE_CATEGORY[k.type] ?? "BREAKING",
    rate: k.rate,
    speed: k.speed,
  }));

  const speeds = pitches.map((p) => p.speed);
  const maxAvgSpeed = Math.max(...speeds);
  const minAvgSpeed = Math.min(...speeds);
  const speedTunnelDifferential = maxAvgSpeed - minAvgSpeed;

  const sumByCat = (cat: PitchCategory) =>
    Number(
      pitches
        .filter((p) => p.category === cat)
        .reduce((acc, p) => acc + p.rate, 0)
        .toFixed(1),
    );

  const fastballShare = sumByCat("FASTBALL");
  const breakingShare = sumByCat("BREAKING");
  const offspeedShare = sumByCat("OFFSPEED");

  return {
    playerId,
    name: entry.name,
    hitType: entry.hitType,
    pitches,
    primaryPitch: pitches[0],
    secondaryPitch: pitches[1] ?? null,
    maxAvgSpeed,
    minAvgSpeed,
    speedTunnelDifferential,
    fastballShare,
    breakingShare,
    offspeedShare,
    arsenalStyle: classifyArsenalStyle(pitches, maxAvgSpeed, fastballShare),
  };
}

/**
 * 선수 ID 또는 선수 이름으로 공식 투구 레퍼토리 및 구속 스카우팅 리포트를 조회한다.
 */
export function getPitcherScoutingReport(
  playerId: string,
  playerName?: string,
): PitcherScoutingReport | null {
  const direct = REPERTOIRE_BY_ID[playerId];
  if (direct) return buildReport(playerId, direct);

  if (playerName) {
    const found = Object.entries(REPERTOIRE_BY_ID).find(([, v]) => v.name === playerName);
    if (found) return buildReport(found[0], found[1]);
  }
  return null;
}

export const TOTAL_SCOUTED_PITCHERS = Object.keys(REPERTOIRE_BY_ID).length;
