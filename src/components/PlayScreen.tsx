import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Word } from '../data/config';
import type { GameStats, MachineEvents, RomajiView } from '../hooks/useTypingGame';
import { PressureGauge } from './PressureGauge';
import { NixieCounter } from './NixieCounter';

type Props = {
  romaji: RomajiView;
  currentWord: Word;
  timeLeft: number;
  stats: GameStats;
  events: MachineEvents;
  imeWarning: boolean;
  onEmitSparks: (x: number, y: number, overdrive: boolean) => void;
};

export const PlayScreen: React.FC<Props> = ({
  romaji,
  currentWord,
  timeLeft,
  stats,
  events,
  imeWarning,
  onEmitSparks,
}) => {
  const [isJammed, setIsJammed] = useState(false);

  const lastTypedCharRef = useRef<HTMLSpanElement | null>(null);
  const nextCharRef = useRef<HTMLSpanElement | null>(null);
  const prevNextPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastHitSeqRef = useRef(events.hitSeq);
  const lastMissSeqRef = useRef(events.missSeq);
  const emitSparksRef = useRef(onEmitSparks);
  emitSparksRef.current = onEmitSparks;

  const isOverdrive = stats.combo >= 20;
  const typedChars = Array.from(romaji.typed);
  const untypedChars = Array.from(romaji.untyped);

  // ミス時のジャム硬直＆画面シェイク・警告ランプ（0.16秒）
  useEffect(() => {
    if (events.missSeq === lastMissSeqRef.current) return;
    lastMissSeqRef.current = events.missSeq;
    if (events.missSeq <= 0) return;

    setIsJammed(true);
    const timer = window.setTimeout(() => {
      setIsJammed(false);
    }, 160);
    return () => window.clearTimeout(timer);
  }, [events.missSeq]);

  // 正解打鍵時の正確な文字座標から火花を飛ばす（単語の最後の1文字でも前フレーム座標を使用）
  useLayoutEffect(() => {
    if (events.hitSeq > lastHitSeqRef.current) {
      let pos: { x: number; y: number } | null = null;
      if (lastTypedCharRef.current) {
        const rect = lastTypedCharRef.current.getBoundingClientRect();
        pos = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.45 };
      } else if (prevNextPosRef.current) {
        pos = prevNextPosRef.current;
      }

      if (pos) {
        emitSparksRef.current(pos.x, pos.y, isOverdrive);
      }
    }
    lastHitSeqRef.current = events.hitSeq;

    if (nextCharRef.current) {
      const rect = nextCharRef.current.getBoundingClientRect();
      prevNextPosRef.current = {
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.45,
      };
    } else {
      prevNextPosRef.current = null;
    }
  }, [events.hitSeq, events.wordId, isOverdrive]);

  const nextBonusIn = 30 - (stats.combo % 30);

  return (
    <div
      className={`factory-panel play-console ${isOverdrive ? 'overdrive-active' : ''} ${isJammed ? 'machine-jammed' : ''}`}
    >
      <span className="rivet rivet-tl" aria-hidden="true" />
      <span className="rivet rivet-tr" aria-hidden="true" />
      <span className="rivet rivet-bl" aria-hidden="true" />
      <span className="rivet rivet-br" aria-hidden="true" />

      {/* 左右の蒸気排気パイプフランジ */}
      <div className="exhaust-pipe exhaust-pipe-left" aria-hidden="true" />
      <div className="exhaust-pipe exhaust-pipe-right" aria-hidden="true" />

      {/* 上部パトランプ警告灯 */}
      <div className="console-header">
        <div
          className={`patlite-lamp ${isJammed ? 'alarm-blaze' : timeLeft <= 10 ? 'alarm-low' : ''}`}
          aria-hidden="true"
        >
          <span className="patlite-dome" />
        </div>

        <div className="console-badge">
          UNIT-01 // {isOverdrive ? 'OVERDRIVE ENGAGED' : 'STEAM DRIVE NOMINAL'}
        </div>

        <div
          className={`patlite-lamp ${isJammed ? 'alarm-blaze' : timeLeft <= 10 ? 'alarm-low' : ''}`}
          aria-hidden="true"
        >
          <span className="patlite-dome" />
        </div>
      </div>

      {/* 計器ダッシュボード：圧力計 × 2 + ニキシー管表示盤 */}
      <div className="dashboard-grid">
        <PressureGauge
          label="SPEED"
          value={stats.averageKPS}
          displayValue={stats.averageKPS.toFixed(1)}
          unit="KPS"
          max={10}
          redZoneStart={7}
          overdrive={isOverdrive}
          jammed={isJammed}
        />

        <div className="dashboard-center">
          <div className="nixie-row">
            <NixieCounter
              label="TIME LEFT"
              value={String(timeLeft).padStart(3, '0')}
              variant={timeLeft <= 10 ? 'danger' : 'amber'}
              size="lg"
            />
            <NixieCounter
              label="SCORE"
              value={String(stats.basicScore).padStart(5, '0')}
              variant={isOverdrive ? 'overdrive' : 'amber'}
              size="md"
            />
          </div>

          <div className="status-lamps-row">
            <div className={`overdrive-badge ${isOverdrive ? 'active' : ''}`}>
              <span className="status-dot" aria-hidden="true" />
              OVERDRIVE {isOverdrive ? 'ON' : `${stats.combo}/20`}
            </div>
            <div className="bonus-meter">
              BONUS TIME IN <span>{nextBonusIn}</span>
            </div>
          </div>
        </div>

        <PressureGauge
          label="COMBO"
          value={Math.min(stats.combo, 30)}
          displayValue={String(stats.combo)}
          unit={isOverdrive ? 'OVR' : 'HIT'}
          max={30}
          redZoneStart={20}
          overdrive={isOverdrive}
          jammed={isJammed}
        />
      </div>

      {imeWarning && (
        <div className="ime-warning" role="alert">
          [WARNING] 日本語入力(IME)がONです。半角英数入力に切り替えてください。
        </div>
      )}

      {/* ベルトコンベア＆タイプライター打刻ステージ */}
      <div className={`conveyor-stage ${isOverdrive ? 'fast' : ''} ${isJammed ? 'jammed' : ''}`}>
        <div className="conveyor-belt conveyor-top" aria-hidden="true">
          <span className="conveyor-roller left" />
          <span className="conveyor-tread" />
          <span className="conveyor-roller right" />
        </div>

        <div key={events.wordId} className="word-plate">
          <span className="rivet rivet-tl" aria-hidden="true" />
          <span className="rivet rivet-tr" aria-hidden="true" />
          <span className="rivet rivet-bl" aria-hidden="true" />
          <span className="rivet rivet-br" aria-hidden="true" />

          <div className="word-display-window">
            <div className="kanji">{currentWord.display}</div>
            <div className="reading">{currentWord.reading}</div>
          </div>

          <div className="typewriter-track">
            {events.hitSeq > 0 && (
              <div key={events.hitSeq} className="striker-arm is-striking" aria-hidden="true">
                <span className="striker-head" />
              </div>
            )}

            <div className="romaji-container" aria-label={romaji.typed + romaji.untyped}>
              {typedChars.map((ch, idx) => {
                const isLatest = idx === typedChars.length - 1;
                return (
                  <span
                    key={`t-${events.wordId}-${idx}`}
                    ref={isLatest ? lastTypedCharRef : undefined}
                    className={`romaji-char stamped ${isLatest ? 'just-stamped' : ''}`}
                  >
                    {ch === ' ' ? '\u00A0' : ch}
                  </span>
                );
              })}

              {untypedChars.map((ch, idx) => {
                const isNext = idx === 0;
                return (
                  <span
                    key={`u-${events.wordId}-${typedChars.length + idx}`}
                    ref={isNext ? nextCharRef : undefined}
                    className={`romaji-char untyped ${isNext ? 'active' : ''}`}
                  >
                    {ch === ' ' ? '\u00A0' : ch}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="conveyor-belt conveyor-bottom" aria-hidden="true">
          <span className="conveyor-roller left" />
          <span className="conveyor-tread" />
          <span className="conveyor-roller right" />
        </div>
      </div>

      <div className="console-footer">
        <span className="metal-tag">[ESC] 緊急停止 / EMERGENCY STOP</span>
        <span className="metal-tag">
          CORRECT: {stats.correctKeys} / MISS: {stats.missKeys}
        </span>
      </div>
    </div>
  );
};
