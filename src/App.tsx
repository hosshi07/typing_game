import { useCallback, useRef, useState } from 'react';
import { StartScreen } from './components/StartScreen';
import { PlayScreen } from './components/PlayScreen';
import { ResultScreen } from './components/ResultScreen';
import { FactoryBackdrop } from './components/FactoryBackdrop';
import { EffectsOverlay } from './components/EffectsOverlay';
import { ToggleSwitch } from './components/ToggleSwitch';
import { useTypingGame } from './hooks/useTypingGame';
import { getDifficulty, getWordsForDifficulty } from './data/config';
import { isSoundEnabled, setSoundEnabled } from './lib/audio';
import type { EffectsOverlayHandle } from './lib/effectsTypes';

function App() {
  const [selectedDiff, setSelectedDiff] = useState('normal');
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const effectsRef = useRef<EffectsOverlayHandle | null>(null);

  const {
    gameState,
    currentWord,
    romaji,
    timeLeft,
    stats,
    events,
    imeWarning,
    startGame,
    resetGame,
  } = useTypingGame();

  const handleStart = (diffId: string) => {
    // 選択された難易度の設定をその場で解決して渡す
    const config = getDifficulty(diffId);
    setSelectedDiff(config.id);
    startGame(getWordsForDifficulty(config.id), config.timeLimit);
  };

  const handleSoundToggle = (checked: boolean) => {
    setSoundEnabled(checked);
    setSoundOn(checked);
  };

  const handleEmitSparks = useCallback((x: number, y: number, overdrive: boolean) => {
    effectsRef.current?.emitSparks(x, y, overdrive);
  }, []);

  const isOverdrive = gameState === 'playing' && stats.combo >= 20;

  return (
    <>
      <FactoryBackdrop
        gameState={gameState}
        combo={stats.combo}
        hitSeq={events.hitSeq}
        missSeq={events.missSeq}
      />

      <EffectsOverlay
        ref={effectsRef}
        overdrive={isOverdrive}
        missSeq={events.missSeq}
        wordClearSeq={events.wordClearSeq}
      />

      <div className="factory-shell">
        <div className="top-control-bar">
          <ToggleSwitch label="AUDIO" checked={soundOn} onChange={handleSoundToggle} />
        </div>

        {gameState === 'idle' && (
          <StartScreen onStart={handleStart} />
        )}

        {gameState === 'playing' && currentWord && (
          <PlayScreen
            romaji={romaji}
            currentWord={currentWord}
            timeLeft={timeLeft}
            stats={stats}
            events={events}
            imeWarning={imeWarning}
            onEmitSparks={handleEmitSparks}
          />
        )}

        {gameState === 'finished' && (
          <ResultScreen
            stats={stats}
            difficulty={selectedDiff}
            onRetry={resetGame}
          />
        )}
      </div>
    </>
  );
}

export default App;
