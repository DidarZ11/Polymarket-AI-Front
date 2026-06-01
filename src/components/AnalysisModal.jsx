import React, { useEffect } from 'react';
import {
  X, Bot, CheckCircle, XCircle, AlertTriangle,
  Newspaper, TrendingUp, TrendingDown, Minus,
  BarChart2
} from 'lucide-react';
import ProbabilityRing from './ProbabilityRing';
import './AnalysisModal.css';

// ─── Конфиги бейджей ────────────────────────────────────────────────────────

const RECOMMENDATION_CONFIG = {
  BUY_YES: { label: 'BUY YES', color: '#00d4aa', bg: 'rgba(0,212,170,0.12)', border: 'rgba(0,212,170,0.3)',  icon: TrendingUp },
  BUY_NO:  { label: 'BUY NO',  color: '#f87171', bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.3)', icon: TrendingDown },
  SKIP:    { label: 'SKIP',    color: '#94a3b8', bg: 'rgba(148,163,184,0.1)',  border: 'rgba(148,163,184,0.2)', icon: Minus },
};

const PRICE_CONFIG = {
  UNDERPRICED: { label: 'Недооценён',       color: '#00d4aa', bg: 'rgba(0,212,170,0.1)',    border: 'rgba(0,212,170,0.25)'    },
  OVERPRICED:  { label: 'Переоценён',        color: '#f87171', bg: 'rgba(248,113,113,0.1)',  border: 'rgba(248,113,113,0.25)'  },
  FAIR:        { label: 'Справедливая цена', color: '#94a3b8', bg: 'rgba(148,163,184,0.08)', border: 'rgba(148,163,184,0.18)' },
};

// ─── Компонент ───────────────────────────────────────────────────────────────

export default function AnalysisModal({ market, analysis, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!market) return null;

  const prob = (() => {
    if (market.probabilityYes != null) return Number(market.probabilityYes);
    const raw = market.probability ?? market.last_price_yes ?? 0;
    return raw > 1 ? raw : raw * 100;
  })();

  const rec   = analysis ? RECOMMENDATION_CONFIG[analysis.recommendation] ?? RECOMMENDATION_CONFIG.SKIP : null;
  const price = analysis ? PRICE_CONFIG[analysis.priceAssessment] ?? null : null;

  // confidence может быть 0-1 или 0-100
  const confidencePct = analysis?.confidence != null
    ? analysis.confidence <= 1 ? Math.round(analysis.confidence * 100) : Math.round(analysis.confidence)
    : null;

  return (
    <div className="panel-overlay" onClick={onClose}>
      <aside className="analysis-panel" onClick={(e) => e.stopPropagation()}>

        {/* ── Шапка ────────────────────────────────── */}
        <div className="ap-header">
          <div className="ap-header__left">
            <div className="ap-header__icon"><Bot size={18} color="#00d4aa" /></div>
            <div>
              <p className="ap-header__title">AI Анализ</p>
              <p className="ap-header__sub">Polymarket Intelligence</p>
            </div>
          </div>
          <button className="ap-close" onClick={onClose}><X size={16} /></button>
        </div>

        {/* ── Вопрос ───────────────────────────────── */}
        <div className="ap-question">
          <p>{market.question}</p>
        </div>

        {/* ── Метрики рынка ────────────────────────── */}
        <div className="ap-market-meta">
          <div className="ap-market-meta__item">
            <ProbabilityRing probability={prob} size={52} />
            <span>Вероятность</span>
          </div>
          {market.volume && (
            <div className="ap-market-meta__item">
              <strong>${Number(market.volume).toLocaleString()}</strong>
              <span>Объём</span>
            </div>
          )}
          {market.end_date && (
            <div className="ap-market-meta__item">
              <strong>{new Date(market.end_date).toLocaleDateString('ru-RU')}</strong>
              <span>Закрытие</span>
            </div>
          )}
        </div>

        {/* ── Тело: анализ или спиннер ─────────────── */}
        <div className="ap-body">
          {!analysis ? (
            <div className="ap-loading">
              <div className="ap-spinner" />
              <span>Агент анализирует рынок...</span>
            </div>
          ) : (
            <>
              {/* 1. Шапка рекомендации */}
              <div className="ap-rec-row">
                {rec && (
                  <div
                    className="ap-rec-badge"
                    style={{ color: rec.color, background: rec.bg, border: `1px solid ${rec.border}` }}
                  >
                    <rec.icon size={16} />
                    <span>{rec.label}</span>
                  </div>
                )}

                {confidencePct != null && (
                  <div className="ap-confidence">
                    <div className="ap-confidence__bar">
                      <div
                        className="ap-confidence__fill"
                        style={{ width: `${confidencePct}%` }}
                      />
                    </div>
                    <span>{confidencePct}% уверенность</span>
                  </div>
                )}

                {price && (
                  <div
                    className="ap-price-badge"
                    style={{ color: price.color, background: price.bg, border: `1px solid ${price.border}` }}
                  >
                    <BarChart2 size={13} />
                    <span>{price.label}</span>
                  </div>
                )}
              </div>

              {/* 2. Summary */}
              {analysis.summary && (
                <div className="ap-section">
                  <div className="ap-section__header">
                    <Bot size={14} color="#00d4aa" />
                    <span>Резюме</span>
                  </div>
                  <p className="ap-summary">{analysis.summary}</p>
                </div>
              )}

              {/* 3. Бычьи / медвежьи факторы */}
              {(analysis.bullishFactors?.length > 0 || analysis.bearishFactors?.length > 0) && (
                <div className="ap-factors">
                  {analysis.bullishFactors?.length > 0 && (
                    <div className="ap-factors__col">
                      <p className="ap-factors__title ap-factors__title--bull">Бычьи факторы</p>
                      <ul>
                        {analysis.bullishFactors.map((f, i) => (
                          <li key={i} className="ap-factor ap-factor--bull">
                            <CheckCircle size={13} />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.bearishFactors?.length > 0 && (
                    <div className="ap-factors__col">
                      <p className="ap-factors__title ap-factors__title--bear">Медвежьи факторы</p>
                      <ul>
                        {analysis.bearishFactors.map((f, i) => (
                          <li key={i} className="ap-factor ap-factor--bear">
                            <XCircle size={13} />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* 4. Риски */}
              {analysis.risks?.length > 0 && (
                <div className="ap-section">
                  <div className="ap-section__header">
                    <AlertTriangle size={14} color="#f59e0b" />
                    <span>Ключевые риски</span>
                  </div>
                  <ul className="ap-risks">
                    {analysis.risks.map((r, i) => (
                      <li key={i} className="ap-risk">
                        <AlertTriangle size={12} />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 5. Новости */}
              {analysis.newsUsed?.length > 0 && (
                <div className="ap-news">
                  <div className="ap-section__header">
                    <Newspaper size={14} color="#64748b" />
                    <span>На основе новостей</span>
                  </div>
                  <ul className="ap-news__list">
                    {analysis.newsUsed.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Fallback: сырой JSON если структура неизвестна */}
              {!analysis.summary && !analysis.recommendation && (
                <pre className="ap-raw">{JSON.stringify(analysis, null, 2)}</pre>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
