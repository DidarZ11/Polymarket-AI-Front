import React, { useState, useEffect, useCallback } from 'react';
import {
  History, TrendingUp, TrendingDown, Minus, BarChart2,
  ChevronDown, ChevronUp, CheckCircle, XCircle,
  AlertTriangle, Newspaper, RefreshCw, Clock
} from 'lucide-react';
import { apiFetch } from '../services/api';
import './Analytics.css';

// ─── Конфиги бейджей (те же что в AnalysisModal) ────────────────────────────

const REC_CONFIG = {
  BUY_YES: { label: 'BUY YES', color: '#00d4aa', bg: 'rgba(0,212,170,0.12)',    border: 'rgba(0,212,170,0.3)',    icon: TrendingUp   },
  BUY_NO:  { label: 'BUY NO',  color: '#f87171', bg: 'rgba(248,113,113,0.12)',  border: 'rgba(248,113,113,0.3)',  icon: TrendingDown },
  SKIP:    { label: 'SKIP',    color: '#94a3b8', bg: 'rgba(148,163,184,0.1)',   border: 'rgba(148,163,184,0.2)',  icon: Minus        },
};

const PRICE_CONFIG = {
  UNDERPRICED: { label: 'Недооценён',       color: '#00d4aa', bg: 'rgba(0,212,170,0.1)',    border: 'rgba(0,212,170,0.25)'    },
  OVERPRICED:  { label: 'Переоценён',        color: '#f87171', bg: 'rgba(248,113,113,0.1)',  border: 'rgba(248,113,113,0.25)'  },
  FAIR:        { label: 'Справедливая цена', color: '#94a3b8', bg: 'rgba(148,163,184,0.08)', border: 'rgba(148,163,184,0.18)' },
};

// ─── Утилита: относительное время ────────────────────────────────────────────

function relativeTime(dateStr) {
  if (!dateStr) return '—';
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60)           return 'только что';
  if (diff < 3600)         return `${Math.floor(diff / 60)} мин назад`;
  if (diff < 86400)        return `${Math.floor(diff / 3600)} ч назад`;
  if (diff < 86400 * 2)    return 'вчера';
  if (diff < 86400 * 7)    return `${Math.floor(diff / 86400)} дн назад`;
  return new Date(dateStr).toLocaleDateString('ru-RU');
}

// ─── Карточка одного анализа ─────────────────────────────────────────────────

function AnalysisCard({ item }) {
  const [expanded, setExpanded] = useState(false);

  const rec   = REC_CONFIG[item.recommendation]   ?? REC_CONFIG.SKIP;
  const price = PRICE_CONFIG[item.priceAssessment] ?? null;

  const confidencePct = item.confidence != null
    ? item.confidence <= 1 ? Math.round(item.confidence * 100) : Math.round(item.confidence)
    : null;

  return (
    <div className={`acard ${expanded ? 'acard--open' : ''}`}>
      {/* Верхняя строка — всегда видна */}
      <button className="acard__header" onClick={() => setExpanded((v) => !v)}>
        <div className="acard__header-left">
          {/* Бейдж рекомендации */}
          <span
            className="acard__rec-badge"
            style={{ color: rec.color, background: rec.bg, border: `1px solid ${rec.border}` }}
          >
            <rec.icon size={12} />
            {rec.label}
          </span>

          {/* Название рынка */}
          <span className="acard__question">
            {item.marketQuestion?.length > 90
              ? item.marketQuestion.slice(0, 90) + '...'
              : item.marketQuestion ?? '—'}
          </span>
        </div>

        <div className="acard__header-right">
          {/* Уверенность */}
          {confidencePct != null && (
            <span className="acard__confidence">{confidencePct}%</span>
          )}

          {/* Оценка цены */}
          {price && (
            <span
              className="acard__price-badge"
              style={{ color: price.color, background: price.bg, border: `1px solid ${price.border}` }}
            >
              <BarChart2 size={11} />
              {price.label}
            </span>
          )}

          {/* Дата */}
          <span className="acard__date">
            <Clock size={12} />
            {relativeTime(item.createdAt ?? item.analyzedAt)}
          </span>

          {/* Стрелка */}
          {expanded ? <ChevronUp size={16} className="acard__arrow" /> : <ChevronDown size={16} className="acard__arrow" />}
        </div>
      </button>

      {/* Развёрнутое тело */}
      {expanded && (
        <div className="acard__body">
          {/* Summary */}
          {item.summary && (
            <p className="acard__summary">{item.summary}</p>
          )}

          {/* Бычьи / медвежьи факторы */}
          {(item.bullishFactors?.length > 0 || item.bearishFactors?.length > 0) && (
            <div className="acard__factors">
              {item.bullishFactors?.length > 0 && (
                <div className="acard__factors-col">
                  <p className="acard__factors-title acard__factors-title--bull">Бычьи факторы</p>
                  <ul>
                    {item.bullishFactors.map((f, i) => (
                      <li key={i}>
                        <CheckCircle size={12} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {item.bearishFactors?.length > 0 && (
                <div className="acard__factors-col">
                  <p className="acard__factors-title acard__factors-title--bear">Медвежьи факторы</p>
                  <ul>
                    {item.bearishFactors.map((f, i) => (
                      <li key={i}>
                        <XCircle size={12} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Риски */}
          {item.risks?.length > 0 && (
            <div className="acard__risks">
              <p className="acard__section-label">
                <AlertTriangle size={12} />
                Ключевые риски
              </p>
              <ul>
                {item.risks.map((r, i) => (
                  <li key={i}><AlertTriangle size={11} /><span>{r}</span></li>
                ))}
              </ul>
            </div>
          )}

          {/* Новости */}
          {item.newsUsed?.length > 0 && (
            <div className="acard__news">
              <p className="acard__section-label">
                <Newspaper size={12} />
                На основе новостей
              </p>
              <ul>
                {item.newsUsed.map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Вкладка: История анализов ───────────────────────────────────────────────

const PAGE_SIZE = 20;

function HistoryTab() {
  const [items, setItems]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError]       = useState(null);
  const [page, setPage]         = useState(0);
  const [hasMore, setHasMore]   = useState(true);

  // Загружаем страницу анализов
  const loadPage = useCallback(async (pageNum, append = false) => {
    try {
      append ? setLoadingMore(true) : setLoading(true);
      const res = await apiFetch(`/api/analyses/recent?page=${pageNum}&size=${PAGE_SIZE}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      // Поддерживаем Spring Page<T> и простой массив
      const newItems = Array.isArray(data) ? data : data.content ?? data.analyses ?? [];
      const last     = Array.isArray(data) ? true : data.last ?? true;

      setItems((prev) => append ? [...prev, ...newItems] : newItems);
      setPage(pageNum);
      setHasMore(!last);
    } catch (e) {
      setError(e.message);
    } finally {
      append ? setLoadingMore(false) : setLoading(false);
    }
  }, []);

  useEffect(() => { loadPage(0); }, [loadPage]);

  if (loading) return (
    <div className="analytics-skeleton">
      {[1, 2, 3, 4].map((i) => <div key={i} className="analytics-skeleton__row" />)}
    </div>
  );

  if (error) return (
    <div className="analytics-error">
      <AlertTriangle size={18} />
      <span>Ошибка загрузки: {error}</span>
      <button onClick={() => { setError(null); loadPage(0); }}>Повторить</button>
    </div>
  );

  if (items.length === 0) return (
    <div className="analytics-empty">
      <History size={40} />
      <p>История анализов пуста</p>
      <span>Нажмите Analyze на любом рынке чтобы создать запись</span>
    </div>
  );

  return (
    <div className="history-list">
      {items.map((item, i) => (
        <AnalysisCard key={item.id ?? i} item={item} />
      ))}

      {/* Пагинация */}
      {hasMore && (
        <button
          className="btn-load-more"
          onClick={() => loadPage(page + 1, true)}
          disabled={loadingMore}
        >
          {loadingMore ? <><RefreshCw size={14} className="spin" /> Загрузка...</> : `Загрузить ещё ${PAGE_SIZE}`}
        </button>
      )}
    </div>
  );
}

// ─── Главный компонент Analytics ─────────────────────────────────────────────

export default function Analytics() {
  const [activeTab, setActiveTab] = useState('history');

  const TABS = [
    { id: 'history', label: 'История анализов', icon: History },
    { id: 'top',     label: 'Топ ставки',       icon: TrendingUp },
  ];

  return (
    <div className="analytics-page">
      {/* Заголовок */}
      <div className="analytics-header">
        <h1 className="analytics-title">Analytics</h1>
        <p className="analytics-subtitle">История и статистика AI анализов</p>
      </div>

      {/* Вкладки */}
      <div className="analytics-tabs">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`analytics-tab ${activeTab === id ? 'analytics-tab--active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Содержимое вкладок */}
      <div className="analytics-content">
        {activeTab === 'history' && <HistoryTab />}
        {activeTab === 'top' && (
          <div className="analytics-coming-soon">
            <TrendingUp size={40} />
            <p>Топ ставки</p>
            <span>Скоро — рейтинг рынков по потенциальной доходности</span>
          </div>
        )}
      </div>
    </div>
  );
}
