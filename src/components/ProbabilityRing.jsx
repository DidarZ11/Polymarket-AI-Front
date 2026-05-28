import React from 'react';

// Цвет кольца по значению вероятности
function getRingColor(probability) {
  if (probability > 60) return '#00d4aa'; // зелёный
  if (probability < 40) return '#f87171'; // красный
  return '#94a3b8';                       // серый
}

export default function ProbabilityRing({ probability, size = 48 }) {
  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * (probability / 100);
  const color = getRingColor(probability);

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Фоновое кольцо */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={5}
        />
        {/* Заполненная дуга */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={5}
          strokeDasharray={`${filled} ${circumference}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.5s ease' }}
        />
      </svg>
      {/* Текст вероятности в центре */}
      <span
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: size < 44 ? '0.6rem' : '0.7rem',
          fontWeight: 700,
          color,
        }}
      >
        {Math.round(probability)}%
      </span>
    </div>
  );
}
