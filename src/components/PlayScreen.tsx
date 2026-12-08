import React from 'react';
import type { Word } from '../data/config';
import type { GameStats, RomajiView } from '../hooks/useTypingGame';

type Props = {
  romaji: RomajiView;
  currentWord: Word;
  timeLeft: number;
  stats: GameStats;
  imeWarning: boolean;
};

export const PlayScreen: React.FC<Props> = ({ romaji, currentWord, timeLeft, stats, imeWarning }) => {
  return (
    <div className="glass-panel">
      <div className="stats-bar">
        <div>スコア: <span style={{color: 'var(--accent-color)'}}>{stats.basicScore}</span></div>
        <div style={{color: stats.combo >= 30 ? 'var(--success-color)' : 'var(--text-muted)'}}>
          {stats.combo > 0 ? `${stats.combo} Combo!` : ''}
        </div>
        <div className={`time-left ${timeLeft <= 10 ? 'warning' : ''}`}>
          {timeLeft}s
        </div>
        <div>KPS: {stats.averageKPS.toFixed(1)}</div>
      </div>

      {imeWarning && (
        <div className="ime-warning" role="alert">
          日本語入力がONになっています。半角英数入力に切り替えてください。
        </div>
      )}

      <div className="word-display">
        <div className="kanji">{currentWord.display}</div>
        <div className="reading">{currentWord.reading}</div>
        
        <div className="romaji-container">
          <span className="typed">{romaji.typed}</span>
          <span className="untyped">{romaji.untyped}</span>
        </div>
      </div>
    </div>
  );
};
