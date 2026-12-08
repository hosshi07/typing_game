export type RankingEntry = {
  id: string;
  name: string;
  score: number;
  date: string;
};

export type AddRankingResult = {
  ranking: RankingEntry[];
  entryId: string;
  rank: number; // 今回のスコアの順位（トップ10圏外なら 10 より大きい）
};

// 取得に失敗した場合は例外を投げる（呼び出し側でエラー表示する）
export async function getRanking(difficulty: string): Promise<RankingEntry[]> {
  const response = await fetch(`/api/ranking/${encodeURIComponent(difficulty)}`);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
}

// 登録に失敗した場合は例外を投げる（呼び出し側でエラー表示する）
export async function addRanking(name: string, score: number, difficulty: string): Promise<AddRankingResult> {
  const response = await fetch(`/api/ranking/${encodeURIComponent(difficulty)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, score }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
}
