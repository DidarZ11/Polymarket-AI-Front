import React, { useEffect } from 'react';
import { X, Bot, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import ProbabilityRing from './ProbabilityRing';
import './AnalysisModal.css';

export default function AnalysisModal({ market, analysis, onClose }) {
  // Закрытие по Escape
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!market) return null;

  const prob = market.probability ?? market.last_price_yes ?? 0;
  const probPercent = prob > 1 ? prob : prob * 100;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Шапка */}
        <div className="modal-header">
          <div className="modal-header__left">
            <div className="modal-icon">
              <Bot size={20} color="#00d4aa" />
            </div>
            <div>
              <h2 className="modal-title">AI Анализ рынка</h2>
              <p className="modal-subtitle">Polymarket Intelligence</p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Вопрос рынка */}
        <div className="modal-question">
          <p>{market.question}</p>
        </div>

        {/* Ключевые метрики рынка */}
        <div className="modal-metrics">
          <div className="modal-metric">
            <ProbabilityRing probability={probPercent} size={64} />
            <span className="modal-metric__label">Вероятность</span>
          </div>
          {market.volume && (
            <div className="modal-metric">
              <div className="modal-metric__big">
                ${Number(market.volume).toLocaleString()}
              </div>
              <span className="modal-metric__label">Объём</span>
            </div>
          )}
          {market.end_date && (
            <div className="modal-metric">
              <div className="modal-metric__big">
                {new Date(market.end_date).toLocaleDateString('ru-RU')}
              </div>
              <span className="modal-metric__label">Дата закрытия</span>
            </div>
          )}
        </div>

        {/* Результат анализа */}
        <div className="modal-analysis">
          <div className="modal-analysis__header">
            <TrendingUp size={16} color="#00d4aa" />
            <span>Анализ агента</span>
          </div>

          {analysis ? (
            <div className="modal-analysis__content">
              {/* Рекомендация */}
              {analysis.recommendation && (
                <div className="analysis-block analysis-block--highlight">
                  <div className="analysis-block__icon">
                    {analysis.recommendation === 'BUY' ? (
                      <CheckCircle size={16} color="#00d4aa" />
                    ) : (
                      <AlertTriangle size={16} color="#f59e0b" />
                    )}
                  </div>
                  <div>
                    <p className="analysis-block__label">Рекомендация</p>
                    <p className="analysis-block__value">{analysis.recommendation}</p>
                  </div>
                </div>
              )}

              {/* Обоснование */}
              {analysis.reasoning && (
                <div className="analysis-block">
                  <p className="analysis-block__label">Обоснование</p>
                  <p className="analysis-block__text">{analysis.reasoning}</p>
                </div>
              )}

              {/* Уверенность */}
              {analysis.confidence !== undefined && (
                <div className="analysis-block">
                  <p className="analysis-block__label">Уверенность агента</p>
                  <div className="confidence-bar-wrapper">
                    <div className="confidence-bar">
                      <div
                        className="confidence-bar__fill"
                        style={{ width: `${analysis.confidence * 100}%` }}
                      />
                    </div>
                    <span className="confidence-bar__label">
                      {(analysis.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              )}

              {/* Дополнительные поля если есть */}
              {analysis.factors && (
                <div className="analysis-block">
                  <p className="analysis-block__label">Ключевые факторы</p>
                  <ul className="analysis-list">
                    {analysis.factors.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Если сырые данные — показать как текст */}
              {!analysis.recommendation && !analysis.reasoning && (
                <pre className="analysis-raw">{JSON.stringify(analysis, null, 2)}</pre>
              )}
            </div>
          ) : (
            <div className="modal-analysis__loading">
              <div className="spinner" />
              <span>Агент анализирует рынок...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
