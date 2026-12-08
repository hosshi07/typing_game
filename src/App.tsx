import { useState } from 'react';
import { StartScreen } from './components/StartScreen';
import { PlayScreen } from './components/PlayScreen';
import { ResultScreen } from './components/ResultScreen';
import { useTypingGame } from './hooks/useTypingGame';
import { getDifficulty, getWordsForDifficulty } from './data/config';

function App() {
  const [selectedDiff, setSelectedDiff] = useState('normal');

  const {
    gameState,
    currentWord,
    romaji,
    timeLeft,
    stats,
    imeWarning,
    startGame,
    resetGame
  } = useTypingGame();

  const handleStart = (diffId: string) => {
    // 選択された難易度の設定をその場で解決して渡す
    const config = getDifficulty(diffId);
    setSelectedDiff(config.id);
    startGame(getWordsForDifficulty(config.id), config.timeLimit);
  };

  return (
    <>
      {gameState === 'idle' && (
        <StartScreen onStart={handleStart} />
      )}
      
      {gameState === 'playing' && currentWord && (
        <PlayScreen 
          romaji={romaji}
          currentWord={currentWord} 
          timeLeft={timeLeft} 
          stats={stats} 
          imeWarning={imeWarning}
        />
      )}
      
      {gameState === 'finished' && (
        <ResultScreen 
          stats={stats} 
          difficulty={selectedDiff}
          onRetry={resetGame} 
        />
      )}
    </>
  );
}

export default App;
