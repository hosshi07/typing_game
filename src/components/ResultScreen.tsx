import React, { useState } from 'react';
import type { GameStats } from '../hooks/useTypingGame';
import { addRanking, type AddRankingResult } from '../lib/ranking';
import { RankingBoard } from './RankingBoard';

type Props = {
  stats: GameStats;
  difficulty: string;
  onRetry: () => void;
};

const RANKING_SIZE = 10;

export const ResultScreen: React.FC<Props> = ({ stats, difficulty, onRetry }) => {
  const [name, setName] = useState('');
  const [result, setResult] = useState<AddRankingResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stats.basicScore <= 0 || result || isSaving) return;

    setIsSaving(true);
    setError(null);
    try {
      setResult(await addRanking(name, stats.basicScore, difficulty));
    } catch (err) {
      console.error('Failed to save ranking to server:', err);
      setError('ランキングの登録に失敗しました。時間をおいてもう一度お試しください。');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="glass-panel result-panel">
      <h1 className="title" style={{marginBottom: '2rem'}}>Result ({difficulty.toUpperCase()})</h1>
      
      <div className="result-grid">
        <div className="result-card">
          <div className="result-label">スコア</div>
          <div className="result-value score-highlight">{stats.basicScore}</div>
        </div>
        <div className="result-card">
          <div className="result-label">正しく打ったキー</div>
          <div className="result-value">{stats.correctKeys}</div>
        </div>
        <div className="result-card">
          <div className="result-label">平均キー/秒 (KPS)</div>
          <div className="result-value">{stats.averageKPS.toFixed(2)}</div>
        </div>
        <div className="result-card">
          <div className="result-label">ミスタイプ</div>
          <div className="result-value" style={{color: 'var(--error-color)'}}>{stats.missKeys}</div>
        </div>
      </div>

      {!result && stats.basicScore > 0 ? (
        <>
          <form className="ranking-form" onSubmit={handleRegister}>
            <input 
              type="text" 
              placeholder="名前を入力してランキングに登録" 
              value={name}
              onChange={e => setName(e.target.value)}
              className="ranking-input"
              maxLength={15}
              disabled={isSaving}
            />
            <button type="submit" className="btn secondary" disabled={isSaving}>
              {isSaving ? '保存中...' : '登録する'}
            </button>
          </form>
          {error && <p className="ranking-error" role="alert">{error}</p>}
        </>
      ) : result ? (
        <div className="ranking-section">
          {result.rank <= RANKING_SIZE ? (
            <p className="ranking-success">ランキングに登録しました！（{result.rank}位）</p>
          ) : (
            <p className="ranking-note">
              今回のスコアはトップ{RANKING_SIZE}圏外のため、ランキングには載りませんでした。
            </p>
          )}
          <RankingBoard 
            difficulty={difficulty} 
            targetId={result.entryId}
            initialRanking={result.ranking}
          />
        </div>
      ) : null}

      <div style={{marginTop: '2rem'}}>
        <button className="btn primary" onClick={onRetry}>タイトルへ戻る</button>
      </div>
    </div>
  );
};
