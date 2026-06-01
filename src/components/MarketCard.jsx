import React, { useState } from 'react';
import { Bot, Calendar, DollarSign, BarChart2 } from 'lucide-react';
import ProbabilityRing from './ProbabilityRing';
import './MarketCard.css';

export default function MarketCard({ market, onAnalyze }) {
  const [imgError, setImgError] = useState(false);

  const prob = (() => {
    if (market.probabilityYes != null) return Number(market.probabilityYes);
    const raw = market.probability ?? market.last_price_yes ?? 0;
    return raw > 1 ? raw : raw * 100;
  })();

  const volume = (() => {
    const v = Number(market.volume ?? market.volume_num ?? 0);
    if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
    if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
    return v ? `$${v}` : '—';
  })();

  const endDate = market.end_date
    ? new Date(market.end_date).toLocaleDateString('ru-RU')
    : '—';

  // Обрезаем название если длиннее 80 символов
  const title = market.question?.length > 80
    ? market.question.slice(0, 80) + '...'
    : market.question ?? '—';

  const hasImage = market.imageUrl && !imgError;

  return (
    <div className="market-card">
      {/* Картинка если есть, иначе градиентный placeholder с иконкой */}
      {hasImage ? (
        <div className="market-card__cover-wrap">
          <img
            src={market.imageUrl}
            alt={title}
            loading="lazy"
            className="market-card__cover"
            onError={() => setImgError(true)}
          />
        </div>
      ) : (
        <div className="market-card__placeholder">
          <BarChart2 size={32} color="rgba(0,212,170,0.35)" />
        </div>
      )}

      <div className="market-card__body">
        <p className="market-card__question">{title}</p>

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

        <div className="market-card__actions">
          <button
            className="btn-card-analyze"
            onClick={() => onAnalyze(market)}
          >
            <Bot size={14} />
            Analyze
          </button>
        </div>
      </div>
    </div>
  );
}
