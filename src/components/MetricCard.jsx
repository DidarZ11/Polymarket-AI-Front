import React from 'react';
import './MetricCard.css';

// Форматирование числа: 1234567 → "1.23M", 1234 → "1.23K"
function formatValue(value, type) {
  if (type === 'currency') {
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
    return `$${value}`;
  }
  if (type === 'percent') return `${value.toFixed(1)}%`;
  if (value >= 1_000) return value.toLocaleString();
  return String(value);
}

export default function MetricCard({ title, value, type, icon: Icon, trend, color }) {
  const displayValue = formatValue(value, type);
  const trendPositive = trend >= 0;

  return (
    <div className="metric-card">
      {/* Фоновый градиент акцента */}
      <div
        className="metric-card__glow"
        style={{ background: `radial-gradient(circle at top right, ${color}18 0%, transparent 70%)` }}
      />

      <div className="metric-card__header">
        <span className="metric-card__title">{title}</span>
        {/* Иконка */}
        <div className="metric-card__icon" style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
          <Icon size={16} color={color} />
        </div>
      </div>

      <div className="metric-card__value">{displayValue}</div>

      {/* Тренд */}
      {trend !== undefined && (
        <div className={`metric-card__trend ${trendPositive ? 'metric-card__trend--up' : 'metric-card__trend--down'}`}>
          <span>{trendPositive ? '▲' : '▼'}</span>
          <span>{Math.abs(trend)}% за 24ч</span>
        </div>
      )}
    </div>
  );
}
