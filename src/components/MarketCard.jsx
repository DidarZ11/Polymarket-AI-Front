import React from 'react';
import { Bot, Calendar, DollarSign } from 'lucide-react';
import ProbabilityRing from './ProbabilityRing';
import './MarketCard.css';

export default function MarketCard({ market, onAnalyze }) {
  // Нормализация вероятности к проценту (0-100)
  const prob = (() => {
    const raw = market.probability ?? market.last_price_yes ?? 0;
    return raw > 1 ? raw : raw * 100;
  })();

  // Форматирование объёма
  const volume = (() => {
    const v = Number(market.volume ?? market.volume_num ?? 0);
    if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
    if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
    return v ? `$${v}` : '—';
  })();

  const endDate = market.end_date
    ? new Date(market.end_date).toLocaleDateString('ru-RU')
    : '—';

  return (
    <div className="market-card">
      {/* Тело карточки */}
      <div className="market-card__body">
        <p className="market-card__question">{market.question}</p>

        {/* Метрики */}
        <div className="market-card__metrics">
          <div className="market-card__metric">
            <ProbabilityRing probability={prob} size={52} />
            <span className="market-card__metric-label">Вероятность</span>
          </div>
          <div className="market-card__metric">
            <div className="market-card__metric-value">
              <DollarSign size={13} style={{ display: 'inline', verticalAlign: 'middle' }} />
              {volume}
            </div>
            <span className="market-card__metric-label">Объём</span>
          </div>
          <div className="market-card__metric">
            <div className="market-card__metric-value">
              <Calendar size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 3 }} />
              {endDate}
            </div>
            <span className="market-card__metric-label">Закрытие</span>
          </div>
        </div>

        {/* Кнопка анализа */}
        <div className="market-card__actions">
          <button
            className="btn-card-analyze"
            onClick={() => onAnalyze(market)}
            title="AI анализ рынка"
          >
            <Bot size={14} />
            Analyze
          </button>
        </div>
      </div>
    </div>
  );
}
