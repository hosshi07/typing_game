import React, { useState } from 'react';
import { DIFFICULTIES } from '../data/config';
import { playSwitchSound } from '../lib/audio';
import { RankingBoard } from './RankingBoard';

type Props = {
  onStart: (difficultyId: string) => void;
};

export const StartScreen: React.FC<Props> = ({ onStart }) => {
  const [rankingDiff, setRankingDiff] = useState('normal');

  const handleStartClick = (diffId: string) => {
    playSwitchSound();
    onStart(diffId);
  };

  const handleTabClick = (diffId: string) => {
    playSwitchSound();
    setRankingDiff(diffId);
  };

  return (
    <div className="start-container">
      <div className="factory-panel main-panel">
        <span className="rivet rivet-tl" aria-hidden="true" />
        <span className="rivet rivet-tr" aria-hidden="true" />
        <span className="rivet rivet-bl" aria-hidden="true" />
        <span className="rivet rivet-br" aria-hidden="true" />

        <div className="nameplate">
          <div className="nameplate-kicker">MECHANICAL FACTORY // UNIT-01</div>
          <h1 className="title">B@Home Typing</h1>
        </div>
        <p className="subtitle">稼働ライン（難易度）を選択して、蒸気機関を起動せよ</p>

        <div className="difficulty-buttons">
          {DIFFICULTIES.map((diff, idx) => (
            <button
              key={diff.id}
              type="button"
              className="mech-btn mech-btn-brass"
              onClick={() => handleStartClick(diff.id)}
            >
              <span className="rivet rivet-tl" aria-hidden="true" />
              <span className="rivet rivet-tr" aria-hidden="true" />
              <span className="rivet rivet-bl" aria-hidden="true" />
              <span className="rivet rivet-br" aria-hidden="true" />
              <span className="mech-btn-code">LINE-0{idx + 1}</span>
              <span className="mech-btn-label">{diff.name}</span>
              <span className="mech-btn-time">{diff.timeLimit}s</span>
            </button>
          ))}
        </div>

        <div className="factory-specs">
          <span>20+ COMBO: OVERDRIVE</span>
          <span>WORD CLEAR: STEAM RELEASE</span>
        </div>
      </div>

      <div className="factory-panel ranking-panel">
        <span className="rivet rivet-tl" aria-hidden="true" />
        <span className="rivet rivet-tr" aria-hidden="true" />
        <span className="rivet rivet-bl" aria-hidden="true" />
        <span className="rivet rivet-br" aria-hidden="true" />

        <div className="ranking-tabs">
          {DIFFICULTIES.map(diff => (
            <button
              key={diff.id}
              type="button"
              className={`mech-tab ${rankingDiff === diff.id ? 'active' : ''}`}
              onClick={() => handleTabClick(diff.id)}
            >
              {diff.name}
            </button>
          ))}
        </div>
        <RankingBoard difficulty={rankingDiff} />
      </div>
    </div>
  );
};
