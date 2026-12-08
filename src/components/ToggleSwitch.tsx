import React from 'react';
import { playSwitchSound } from '../lib/audio';

type Props = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export const ToggleSwitch: React.FC<Props> = ({ label, checked, onChange }) => {
  const handleToggle = () => {
    const next = !checked;
    onChange(next);
    if (next) {
      playSwitchSound();
    }
  };

  return (
    <div className="toggle-plate">
      <span className="rivet rivet-tl" aria-hidden="true" />
      <span className="rivet rivet-tr" aria-hidden="true" />
      <span className="rivet rivet-bl" aria-hidden="true" />
      <span className="rivet rivet-br" aria-hidden="true" />

      <span className="toggle-label">{label}</span>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={`${label} ${checked ? 'ON' : 'OFF'}`}
        className={`toggle-switch ${checked ? 'is-on' : 'is-off'}`}
        onClick={handleToggle}
      >
        <span className="toggle-track">
          <span className="toggle-bat" />
        </span>
      </button>

      <span className={`toggle-lamp ${checked ? 'lit' : ''}`} aria-hidden="true" />
    </div>
  );
};
