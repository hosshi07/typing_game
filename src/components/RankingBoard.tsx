import React, { useEffect, useState } from 'react';
import { getRanking, type RankingEntry } from '../lib/ranking';

type Props = {
  difficulty: string;
  // 強調表示する登録済みエントリのID
  targetId?: string;
  // 既に取得済みのランキング（指定時はサーバーへ再取得しない）
  initialRanking?: RankingEntry[];
};

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; ranking: RankingEntry[] };

export const RankingBoard: React.FC<Props> = ({ difficulty, targetId, initialRanking }) => {
  const [state, setState] = useState<LoadState>(
    initialRanking ? { status: 'loaded', ranking: initialRanking } : { status: 'loading' }
  );

  useEffect(() => {
    if (initialRanking) {
      setState({ status: 'loaded', ranking: initialRanking });
      return;
    }

    let mounted = true;
    setState({ status: 'loading' });
    getRanking(difficulty)
      .then(ranking => {
        if (mounted) setState({ status: 'loaded', ranking });
      })
      .catch(e => {
        console.error('Failed to load ranking from server:', e);
        if (mounted) setState({ status: 'error' });
      });
    return () => {
      mounted = false;
    };
  }, [difficulty, initialRanking]);

  if (state.status === 'loading') {
    return <div className="ranking-empty">データ読込中...</div>;
  }

  if (state.status === 'error') {
    return <div className="ranking-empty">ランキングを読み込めませんでした</div>;
  }

  const { ranking } = state;
  if (ranking.length === 0) {
    return <div className="ranking-empty">まだ記録が刻印されていません</div>;
  }

  // 登録したスコアがある場合はその順位の周辺を表示、それ以外はTop10
  const displayList = ranking.map((entry, index) => ({ entry, rank: index + 1 }));
  const targetIndex = targetId ? ranking.findIndex(e => e.id === targetId) : -1;

  const filteredList = targetIndex !== -1
    ? displayList.slice(Math.max(0, targetIndex - 2), targetIndex + 3)
    : displayList.slice(0, 10);

  return (
    <div className="ranking-board">
      <h2 className="ranking-title">
        {targetIndex !== -1 ? 'YOUR RECORD' : 'TOP 10 LEDGER'}
      </h2>
      <table className="ranking-table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Name</th>
            <th>Score</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {filteredList.map(({ entry, rank }) => {
            const dateStr = new Date(entry.date).toLocaleDateString();
            const isTarget = rank - 1 === targetIndex;
            return (
              <tr
                key={entry.id}
                className={`${rank <= 3 ? `rank-${rank}` : ''} ${isTarget ? 'is-target-row' : ''}`}
              >
                <td className="rank-col">
                  <span className="rank-medal">{rank}</span>
                </td>
                {/* 万一不正なデータが混入していても描画が壊れないよう文字列・数値に変換 */}
                <td className="name-col">{String(entry.name)}</td>
                <td className="score-col">{Number(entry.score)}</td>
                <td className="date-col">{dateStr}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
