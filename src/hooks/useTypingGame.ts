import { useState, useEffect, useCallback, useRef } from 'react';
import { TypingSession } from '../lib/romajiParser';
import type { Word } from '../data/config';
import { playTypeSound, playMissSound, playFinishSound } from '../lib/audio';

export type GameState = 'idle' | 'playing' | 'finished';

export type GameStats = {
  correctKeys: number;
  missKeys: number;
  averageKPS: number;
  basicScore: number;
  combo: number;
};

// 画面表示用のローマ字（入力済み / 未入力）
export type RomajiView = {
  typed: string;
  untyped: string;
};

// 機械演出のトリガー用連番カウンタ
export type MachineEvents = {
  hitSeq: number;
  missSeq: number;
  wordClearSeq: number;
  wordId: number;
};

const INITIAL_STATS: GameStats = {
  correctKeys: 0,
  missKeys: 0,
  averageKPS: 0,
  basicScore: 0,
  combo: 0,
};

const INITIAL_EVENTS: MachineEvents = {
  hitSeq: 0,
  missSeq: 0,
  wordClearSeq: 0,
  wordId: 0,
};

// Fisher-Yates シャッフル（sort + Math.random は偏りが出るため使わない）
function shuffle<T>(arr: readonly T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// コンボ数に応じた追加時間（秒）
function comboBonusSeconds(combo: number): number {
  if (combo === 30) return 1;
  if (combo === 60) return 2;
  if (combo >= 90 && combo % 30 === 0) return 3;
  return 0;
}

function toRomajiView(session: TypingSession): RomajiView {
  return { typed: session.getTypedRomaji(), untyped: session.getRemainingRomaji() };
}

export function useTypingGame() {
  // ---- 画面描画に使う state ----
  const [gameState, setGameState] = useState<GameState>('idle');
  const [currentWord, setCurrentWord] = useState<Word | null>(null);
  const [romaji, setRomaji] = useState<RomajiView>({ typed: '', untyped: '' });
  const [timeLeft, setTimeLeft] = useState(0);
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS);
  const [events, setEvents] = useState<MachineEvents>(INITIAL_EVENTS);
  const [imeWarning, setImeWarning] = useState(false);

  // ---- ゲーム進行用の値（キー入力ハンドラから常に最新値を参照するため ref で保持） ----
  const gameStateRef = useRef<GameState>('idle');
  const sessionRef = useRef<TypingSession | null>(null);
  const currentWordRef = useRef<Word | null>(null);
  const wordsListRef = useRef<Word[]>([]);
  // 使い切るまで同じ単語を出さないための残りリスト（末尾から取り出す）
  const availableWordsRef = useRef<Word[]>([]);
  const comboRef = useRef(0);
  const timeLeftRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const endGame = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    gameStateRef.current = 'finished';
    stopTimer();

    // 最終的なKPSの確定
    const timeElapsed = (Date.now() - startTimeRef.current) / 1000;
    setStats(prev => ({
      ...prev,
      averageKPS: timeElapsed > 0 ? prev.correctKeys / timeElapsed : 0,
    }));
    setImeWarning(false);
    setGameState('finished');
  }, [stopTimer]);

  const resetGame = useCallback(() => {
    stopTimer();
    gameStateRef.current = 'idle';
    setImeWarning(false);
    setGameState('idle');
  }, [stopTimer]);

  const nextWord = useCallback(() => {
    const words = wordsListRef.current;
    if (words.length === 0) return;

    // 候補が空なら単語リストをシャッフルして補充
    if (availableWordsRef.current.length === 0) {
      const bag = shuffle(words);
      // 補充の境目で直前と同じ単語が連続しないようにする
      const last = bag.length - 1;
      if (last > 0 && bag[last] === currentWordRef.current) {
        [bag[0], bag[last]] = [bag[last], bag[0]];
      }
      availableWordsRef.current = bag;
    }

    const word = availableWordsRef.current.pop()!;
    const session = new TypingSession(word.reading);
    currentWordRef.current = word;
    sessionRef.current = session;
    setCurrentWord(word);
    setRomaji(toRomajiView(session));
    setEvents(prev => ({ ...prev, wordId: prev.wordId + 1 }));
  }, []);

  // 難易度ごとの単語リストと制限時間は、開始時に引数で受け取る
  // （state 経由で受け渡すと、難易度変更直後に古い設定で始まってしまうため）
  const startGame = useCallback((words: Word[], timeLimit: number) => {
    stopTimer();

    wordsListRef.current = words;
    availableWordsRef.current = [];
    currentWordRef.current = null;
    comboRef.current = 0;
    timeLeftRef.current = timeLimit;
    startTimeRef.current = Date.now();
    gameStateRef.current = 'playing';

    setStats(INITIAL_STATS);
    setEvents(INITIAL_EVENTS);
    setTimeLeft(timeLimit);
    setImeWarning(false);
    setGameState('playing');
    nextWord();

    timerRef.current = window.setInterval(() => {
      timeLeftRef.current = Math.max(0, timeLeftRef.current - 1);
      setTimeLeft(timeLeftRef.current);
      if (timeLeftRef.current <= 0) {
        endGame();
      }
    }, 1000);
  }, [stopTimer, nextWord, endGame]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (gameStateRef.current !== 'playing') return;
    const session = sessionRef.current;
    if (!session) return;

    // プレイ中にスペースキーで画面がスクロールするのを防ぐ
    if (e.key === ' ') e.preventDefault();

    if (e.key === 'Escape') {
      endGame();
      return;
    }

    // 日本語入力(IME)がONのときは 'Process' が届くため、ユーザーに知らせる
    if (e.isComposing || e.key === 'Process') {
      setImeWarning(true);
      return;
    }

    // キーの押しっぱなしによる連続入力は無視
    if (e.repeat) return;
    // Ctrl / Alt / Meta との組み合わせ（ショートカット）は入力として扱わない
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    // Shift などの修飾キー単体は無視 (文字長が1のみ判定)
    if (e.key.length !== 1) return;

    setImeWarning(false);

    if (session.typeChar(e.key)) {
      const combo = comboRef.current + 1;
      comboRef.current = combo;

      // コンボによる時間追加
      const bonus = comboBonusSeconds(combo);
      if (bonus > 0) {
        timeLeftRef.current += bonus;
        setTimeLeft(timeLeftRef.current);
      }

      setStats(prev => ({
        ...prev,
        correctKeys: prev.correctKeys + 1,
        basicScore: prev.basicScore + 10,
        combo,
      }));

      // 単語を打ち終わったか
      if (session.isFinished()) {
        playFinishSound();
        setEvents(prev => ({
          ...prev,
          hitSeq: prev.hitSeq + 1,
          wordClearSeq: prev.wordClearSeq + 1,
        }));
        nextWord();
      } else {
        playTypeSound(combo);
        setEvents(prev => ({ ...prev, hitSeq: prev.hitSeq + 1 }));
        setRomaji(toRomajiView(session));
      }
    } else {
      comboRef.current = 0; // ミスでコンボリセット
      playMissSound();
      setStats(prev => ({
        ...prev,
        missKeys: prev.missKeys + 1,
        combo: 0,
      }));
      setEvents(prev => ({ ...prev, missSeq: prev.missSeq + 1 }));
    }
  }, [endGame, nextWord]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // アンマウント時にタイマーを確実に止める
  useEffect(() => stopTimer, [stopTimer]);

  // 現在のリアルタイムKPSを計算（タイマーで毎秒再描画される）
  const elapsedMs = Date.now() - startTimeRef.current;
  const currentKPS = gameState === 'playing' && elapsedMs > 0
    ? stats.correctKeys / (elapsedMs / 1000)
    : stats.averageKPS;

  return {
    gameState,
    currentWord,
    romaji,
    timeLeft,
    stats: { ...stats, averageKPS: currentKPS },
    events,
    imeWarning,
    startGame,
    resetGame,
  };
}
