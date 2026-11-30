/**
 * 네이버 스포츠 API 를 부를 때 쓰는 헤더.
 *
 * 예전에는 브라우저인 척하는 User-Agent 와 `Referer: https://sports.naver.com/` 을
 * 붙였다. 우리 서버 요청을 네이버 자기 사이트에서 나간 것처럼 보이게 하는 것이라
 * 정직하지 않았고, 확인해 보니 **필요하지도 않았다.** 헤더를 아예 빼도, 이 앱
 * 이름을 그대로 적어도 모든 엔드포인트가 200 을 준다(2026-09-27 확인).
 *
 * 그래서 우리가 누구인지 그대로 밝힌다. 차단되면 차단되는 대로 받아들이는 게
 * 맞고, 숨겨서 통과하는 것은 이 프로젝트에서 하지 않기로 했다.
 */
export const NAVER_HEADERS = {
  'User-Agent': 'kbo-ai-brief/1.0 (personal hobby project)',
} as const;

/**
 * 네이버 스포츠 API 게이트웨이(`api-gw.sports.naver.com`)의 일부 로드밸런서 노드가 간헐적으로
 * 무응답(timeout/ECONNRESET) 상태에 빠지는 현상을 방어하기 위해 짧은 타임아웃과 즉시 재시도를 수행한다.
 */
export async function fetchNaverJson<T = any>(
  url: string,
  options?: { revalidate?: number; noStore?: boolean; timeoutMs?: number; retries?: number },
): Promise<T> {
  const retries = options?.retries ?? 6;
  const timeoutMs = options?.timeoutMs ?? 2000;
  let lastError: unknown;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const fetchInit: RequestInit = {
        headers: NAVER_HEADERS,
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      };
      const res = await fetch(url, fetchInit);
      if (!res.ok) throw new Error(`naver ${res.status} ${url}`);
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`naver fetch failed: ${url}`);
}

/**
 * 캐시 주기 (초).
 *
 * 남의 서버를 부르는 것이므로 호출 횟수를 줄이는 게 예의이자 위험 관리다.
 * **끝난 시즌과 끝난 경기는 더 이상 바뀌지 않으므로** 길게 잡아도 손해가 없다.
 * 진행 중인 것만 짧게 둔다.
 *
 * Next 의 시간 기반 재검증은 stale-while-revalidate 라서, 기한이 지나도 낡은 값이
 * 먼저 나가고 갱신은 뒤에서 돈다. 끝난 시즌은 그래도 상관없지만 진행 중인 것은
 * 문제가 되므로 화면에 데이터 기준일을 띄운다 (docs/PREDICTION.md 참고).
 */
export const REVALIDATE = {
  /** 끝난 시즌·끝난 경기. 30일 */
  archived: 60 * 60 * 24 * 30,
  /** 진행 중인 시즌의 누적 기록. 15분 */
  season: 60 * 15,
  /** 진행 중인 시즌의 일정·상대전적처럼 하루 단위로만 바뀌는 것. 1시간 */
  daily: 60 * 60,
  /** 곧 시작할 경기의 프리뷰. 10분 */
  preview: 60 * 10,
} as const;
