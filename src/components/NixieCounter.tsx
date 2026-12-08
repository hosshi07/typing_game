import React from 'react';

type Props = {
  label: string;
  value: string;
  variant?: 'amber' | 'danger' | 'overdrive';
  size?: 'sm' | 'md' | 'lg';
};

export const NixieCounter: React.FC<Props> = ({
  label,
  value,
  variant = 'amber',
  size = 'md',
}) => {
  const digits = Array.from(value);

  return (
    <div className={`nixie-counter nixie-${size} nixie-${variant}`}>
      <div className="nixie-plate">{label}</div>
      <div className="nixie-housing" aria-label={`${label}: ${value}`}>
        {digits.map((ch, idx) => (
          <span key={idx} className="nixie-slot">
            <span className="nixie-digit">{ch}</span>
          </span>
        ))}
      </div>
    </div>
  );
};
