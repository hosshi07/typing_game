import React, { useState } from 'react';
import type { GameStats } from '../hooks/useTypingGame';
import { addRanking, type AddRankingResult } from '../lib/ranking';
import { playSwitchSound } from '../lib/audio';
import { RankingBoard } from './RankingBoard';
import { NixieCounter } from './NixieCounter';
import { PressureGauge } from './PressureGauge';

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

    playSwitchSound();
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

  const handleRetryClick = () => {
    playSwitchSound();
    onRetry();
  };

  return (
    <div className="factory-panel result-panel">
      <span className="rivet rivet-tl" aria-hidden="true" />
      <span className="rivet rivet-tr" aria-hidden="true" />
      <span className="rivet rivet-bl" aria-hidden="true" />
      <span className="rivet rivet-br" aria-hidden="true" />

      <div className="nameplate">
        <div className="nameplate-kicker">OPERATION REPORT // {difficulty.toUpperCase()}</div>
        <h1 className="title">Result ({difficulty.toUpperCase()})</h1>
      </div>

      <div className="result-dashboard">
        <div className="result-gauge-wrap">
          <PressureGauge
            label="AVG SPEED"
            value={stats.averageKPS}
            displayValue={stats.averageKPS.toFixed(2)}
            unit="KPS"
            max={10}
            redZoneStart={7}
          />
        </div>

        <div className="result-grid">
          <div className="result-card">
            <NixieCounter
              label="FINAL SCORE"
              value={String(stats.basicScore).padStart(5, '0')}
              variant="amber"
              size="lg"
            />
          </div>
          <div className="result-card">
            <NixieCounter
              label="CORRECT KEYS"
              value={String(stats.correctKeys).padStart(4, '0')}
              variant="amber"
              size="md"
            />
          </div>
          <div className="result-card">
            <NixieCounter
              label="MISS / JAM"
              value={String(stats.missKeys).padStart(3, '0')}
              variant={stats.missKeys > 0 ? 'danger' : 'amber'}
              size="md"
            />
          </div>
        </div>
      </div>

      {!result && stats.basicScore > 0 ? (
        <>
          <form className="ranking-form" onSubmit={handleRegister}>
            <input
              type="text"
              placeholder="識別名を入力して台帳に刻印"
              value={name}
              onChange={e => setName(e.target.value)}
              className="ranking-input"
              maxLength={15}
              disabled={isSaving}
            />
            <button type="submit" className="mech-btn mech-btn-brass mech-btn-inline" disabled={isSaving}>
              <span className="rivet rivet-tl" aria-hidden="true" />
              <span className="rivet rivet-tr" aria-hidden="true" />
              <span className="rivet rivet-bl" aria-hidden="true" />
              <span className="rivet rivet-br" aria-hidden="true" />
              {isSaving ? '刻印中...' : '登録する'}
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

      <div style={{ marginTop: '2rem' }}>
        <button type="button" className="mech-btn mech-btn-iron" onClick={handleRetryClick}>
          <span className="rivet rivet-tl" aria-hidden="true" />
          <span className="rivet rivet-tr" aria-hidden="true" />
          <span className="rivet rivet-bl" aria-hidden="true" />
          <span className="rivet rivet-br" aria-hidden="true" />
          タイトルへ戻る
        </button>
      </div>
    </div>
  );
};
