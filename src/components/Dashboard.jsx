import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3, TrendingUp, DollarSign, Activity,
  ArrowRight, TrendingDown, Minus, Clock, Bot
} from 'lucide-react';
import MetricCard from './MetricCard';
import ProbabilityRing from './ProbabilityRing';
import AnalysisModal from './AnalysisModal';
import { apiFetch } from '../services/api';
import heroBanner from '../assets/hero baner.png';
import './Dashboard.css';

// ─── Конфиг бейджей рекомендации ────────────────────────────────────────────

const REC_CONFIG = {
  BUY_YES: { label: 'BUY YES', color: '#00d4aa', bg: 'rgba(0,212,170,0.12)',   border: 'rgba(0,212,170,0.3)',   icon: TrendingUp   },
  BUY_NO:  { label: 'BUY NO',  color: '#f87171', bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.3)', icon: TrendingDown },
  SKIP:    { label: 'SKIP',    color: '#94a3b8', bg: 'rgba(148,163,184,0.1)',  border: 'rgba(148,163,184,0.2)', icon: Minus        },
};

// Относительное время
function relTime(dateStr) {
  if (!dateStr) return '—';
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60)        return 'только что';
  if (diff < 3600)      return `${Math.floor(diff / 60)} мин назад`;
  if (diff < 86400)     return `${Math.floor(diff / 3600)} ч назад`;
  if (diff < 86400 * 2) return 'вчера';
  return new Date(dateStr).toLocaleDateString('ru-RU');
}

// Форматирование объёма
function fmtVol(v) {
  const n = Number(v ?? 0);
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`;
  return n ? `$${n}` : '—';
}

// ─── Мини-карточка рынка (топ-5) ────────────────────────────────────────────

function TopMarketCard({ market }) {
  const prob = (() => {
    if (market.probabilityYes != null) return Number(market.probabilityYes);
    const raw = market.probability ?? market.last_price_yes ?? 0;
    return raw > 1 ? raw : raw * 100;
  })();

  return (
    <div className="top-market-card">
      <div className="top-market-card__prob">
        <ProbabilityRing probability={prob} size={44} />
      </div>
      <div className="top-market-card__info">
        <p className="top-market-card__question">
          {market.question?.length > 70 ? market.question.slice(0, 70) + '...' : market.question}
        </p>
        <span className="top-market-card__volume">{fmtVol(market.volume ?? market.volume_num)}</span>
      </div>
    </div>
  );
}

// ─── Мини-карточка анализа (последние 3) ────────────────────────────────────

function RecentAnalysisCard({ item, onOpen }) {
  const rec = REC_CONFIG[item.recommendation] ?? REC_CONFIG.SKIP;
  const confidencePct = item.confidence != null
    ? item.confidence <= 1 ? Math.round(item.confidence * 100) : Math.round(item.confidence)
    : null;

  return (
    <div className="recent-analysis-card" onClick={() => onOpen(item)}>
      <div className="recent-analysis-card__top">
        <span
          className="recent-analysis-card__badge"
          style={{ color: rec.color, background: rec.bg, border: `1px solid ${rec.border}` }}
        >
          <rec.icon size={11} />
          {rec.label}
        </span>
        {confidencePct != null && (
          <span className="recent-analysis-card__confidence">{confidencePct}%</span>
        )}
        <span className="recent-analysis-card__date">
          <Clock size={11} />
          {relTime(item.createdAt ?? item.analyzedAt)}
        </span>
      </div>
      <p className="recent-analysis-card__question">
        {item.marketQuestion?.length > 80
          ? item.marketQuestion.slice(0, 80) + '...'
          : item.marketQuestion ?? '—'}
      </p>
    </div>
  );
}

// ─── Главный компонент Dashboard ─────────────────────────────────────────────

export default function Dashboard({ onNavigate }) {
  // Метрики
  const [stats, setStats]               = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Топ-5 рынков
  const [topMarkets, setTopMarkets]           = useState([]);
  const [topLoading, setTopLoading]           = useState(true);

  // Последние 3 анализа
  const [recentAnalyses, setRecentAnalyses]   = useState([]);
  const [recentLoading, setRecentLoading]     = useState(true);

  // Модальное окно для просмотра анализа
  const [openedAnalysis, setOpenedAnalysis]   = useState(null);

  // Загрузка метрик
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const res = await apiFetch('/api/markets/stats');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setStats(await res.json());
    } catch { /* MetricCard покажет 0 */ }
    finally { setStatsLoading(false); }
  }, []);

  // Топ-5 по объёму — GET /api/markets?size=5
  const fetchTop = useCallback(async () => {
    try {
      setTopLoading(true);
      const res = await apiFetch('/api/markets?page=0&size=5');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const items = Array.isArray(data) ? data : data.content ?? data.markets ?? [];
      setTopMarkets(items.slice(0, 5));
    } catch { /* показываем пустой список */ }
    finally { setTopLoading(false); }
  }, []);

  // Последние 3 анализа — GET /api/analyses/recent?size=3
  const fetchRecent = useCallback(async () => {
    try {
      setRecentLoading(true);
      const res = await apiFetch('/api/analyses/recent?page=0&size=3');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const items = Array.isArray(data) ? data : data.content ?? data.analyses ?? [];
      setRecentAnalyses(items.slice(0, 3));
    } catch { /* показываем пустой список */ }
    finally { setRecentLoading(false); }
  }, []);

  // Запускаем все три запроса параллельно
  useEffect(() => {
    fetchStats();
    fetchTop();
    fetchRecent();
  }, [fetchStats, fetchTop, fetchRecent]);

  const totalMarkets   = stats?.totalMarkets   ?? stats?.total_markets   ?? 0;
  const avgProbability = stats?.avgProbability ?? stats?.avg_probability ?? 0;
  const totalVolume    = stats?.totalVolume    ?? stats?.total_volume    ?? 0;
  const activeMarkets  = stats?.activeMarkets  ?? stats?.active_markets  ?? 0;

  return (
    <div className="dashboard">
      {/* ── Hero баннер ──────────────────────────────────────────────────── */}
      <div className="hero-banner">
        <img src={heroBanner} alt="Polymarket AI Agent" className="hero-banner__img" />
        <div className="hero-banner__overlay" />
        <div className="hero-banner__content">
          <h2 className="hero-banner__title">Polymarket AI Agent</h2>
          <p className="hero-banner__subtitle">Мониторинг рынков в реальном времени</p>
        </div>
      </div>

      {/* ── 4 метрики ────────────────────────────────────────────────────── */}
      {statsLoading ? (
        <div className="metrics-skeleton">
          {[1,2,3,4].map((i) => <div key={i} className="skeleton-card" />)}
        </div>
      ) : (
        <div className="metrics-grid">
          <MetricCard title="Total Markets"   value={totalMarkets}   type="number"   icon={BarChart3}  color="#00d4aa" />
          <MetricCard title="Avg Probability" value={avgProbability} type="percent"  icon={TrendingUp} color="#06b6d4" />
          <MetricCard title="Total Volume"    value={totalVolume}    type="currency" icon={DollarSign} color="#8b5cf6" />
          <MetricCard title="Active Markets"  value={activeMarkets}  type="number"   icon={Activity}   color="#f59e0b" />
        </div>
      )}

      {/* ── Топ 5 рынков по объёму ───────────────────────────────────────── */}
      <div className="overview-section glass-card">
        <div className="overview-section__header">
          <h2 className="panel-title">
            <TrendingUp size={18} color="#00d4aa" />
            Топ 5 рынков по объёму
          </h2>
          <button className="btn-see-all" onClick={() => onNavigate?.('markets')}>
            Смотреть все рынки <ArrowRight size={14} />
          </button>
        </div>

        {topLoading ? (
          <div className="overview-skeleton">
            {[1,2,3,4,5].map((i) => <div key={i} className="overview-skeleton__row" />)}
          </div>
        ) : topMarkets.length === 0 ? (
          <p className="overview-empty">Нет данных. Нажмите Sync Markets на странице Markets.</p>
        ) : (
          <div className="top-markets-list">
            {topMarkets.map((m) => <TopMarketCard key={m.id} market={m} />)}
          </div>
        )}
      </div>

      {/* ── Последние анализы ────────────────────────────────────────────── */}
      <div className="overview-section glass-card">
        <div className="overview-section__header">
          <h2 className="panel-title">
            <Bot size={18} color="#00d4aa" />
            Последние анализы
          </h2>
          <button className="btn-see-all" onClick={() => onNavigate?.('analytics')}>
            Вся история <ArrowRight size={14} />
          </button>
        </div>

        {recentLoading ? (
          <div className="overview-skeleton">
            {[1,2,3].map((i) => <div key={i} className="overview-skeleton__row" />)}
          </div>
        ) : recentAnalyses.length === 0 ? (
          <p className="overview-empty">Анализов пока нет. Нажмите Analyze на любом рынке.</p>
        ) : (
          <div className="recent-analyses-list">
            {recentAnalyses.map((a, i) => (
              <RecentAnalysisCard key={a.id ?? i} item={a} onOpen={setOpenedAnalysis} />
            ))}
          </div>
        )}
      </div>

      {/* Модалка просмотра анализа (без нового запроса — данные уже есть) */}
      {openedAnalysis && (
        <AnalysisModal
          market={{ question: openedAnalysis.marketQuestion, probabilityYes: openedAnalysis.probabilityYes, volume: openedAnalysis.volume, end_date: openedAnalysis.endDate }}
          analysis={openedAnalysis}
          onClose={() => setOpenedAnalysis(null)}
        />
      )}
    </div>
  );
}
