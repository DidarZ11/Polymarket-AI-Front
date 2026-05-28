import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3, TrendingUp, DollarSign, Activity,
  RefreshCw, Search, Bot, Calendar, ChevronUp, ChevronDown,
  LayoutGrid, List
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip
} from 'recharts';
import MetricCard from './MetricCard';
import ProbabilityRing from './ProbabilityRing';
import AnalysisModal from './AnalysisModal';
import MarketCard from './MarketCard';
import heroBanner from '../assets/hero baner.png';
import sadGirlImg from '../assets/Anime_girl_sad_on_island_202605282333.jpeg';
import './Dashboard.css';

// Цвета для pie-chart секторов
const CHART_COLORS = ['#00d4aa', '#06b6d4', '#8b5cf6', '#f59e0b', '#f87171'];

export default function Dashboard() {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('volume');
  const [sortDir, setSortDir] = useState('desc');
  // Переключатель вид: 'table' | 'cards'
  const [viewMode, setViewMode] = useState('table');

  // Состояние модального окна AI анализа
  const [selectedMarket, setSelectedMarket] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Загрузка рынков с бэкенда
  const fetchMarkets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/markets');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setMarkets(Array.isArray(data) ? data : data.markets ?? []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMarkets(); }, [fetchMarkets]);

  // Синхронизация рынков через POST /api/markets/sync
  const handleSync = async () => {
    try {
      setSyncing(true);
      const res = await fetch('/api/markets/sync', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fetchMarkets();
    } catch (e) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  };

  // AI анализ рынка GET /api/markets/{id}/analyze
  const handleAnalyze = async (market) => {
    setSelectedMarket(market);
    setAnalysis(null);
    setAnalyzing(true);
    try {
      const res = await fetch(`/api/markets/${market.id}/analyze`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAnalysis(data);
    } catch (e) {
      setAnalysis({ error: e.message });
    } finally {
      setAnalyzing(false);
    }
  };

  // Нормализация вероятности к проценту
  const normProb = (m) => {
    const raw = m.probability ?? m.last_price_yes ?? 0;
    return raw > 1 ? raw : raw * 100;
  };

  const normVolume = (m) => Number(m.volume ?? m.volume_num ?? 0);

  // Вычисление топ-метрик
  const totalMarkets = markets.length;
  const avgProbability = markets.length
    ? markets.reduce((s, m) => s + normProb(m), 0) / markets.length
    : 0;
  const totalVolume = markets.reduce((s, m) => s + normVolume(m), 0);
  const activeMarkets = markets.filter((m) => m.active !== false).length;

  // Топ-5 рынков для pie-chart
  const chartData = [...markets]
    .sort((a, b) => normVolume(b) - normVolume(a))
    .slice(0, 5)
    .map((m) => ({
      name: m.question?.slice(0, 30) + '...',
      value: normVolume(m),
    }));

  // Фильтр + сортировка
  const filteredMarkets = markets
    .filter((m) => m.question?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      let va, vb;
      if (sortField === 'probability') { va = normProb(a); vb = normProb(b); }
      else if (sortField === 'volume') { va = normVolume(a); vb = normVolume(b); }
      else { va = a.question ?? ''; vb = b.question ?? ''; }
      if (typeof va === 'string') return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      return sortDir === 'asc' ? va - vb : vb - va;
    });

  // Переключение сортировки по столбцу
  const toggleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('desc'); }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronUp size={14} style={{ opacity: 0.3 }} />;
    return sortDir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <div className="dashboard">
      {/* Заголовок страницы */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Dashboard</h1>
          <p className="dashboard-subtitle">
            Мониторинг предсказательных рынков в реальном времени
          </p>
        </div>
        <button
          className={`btn-sync ${syncing ? 'btn-sync--loading' : ''}`}
          onClick={handleSync}
          disabled={syncing}
        >
          <RefreshCw size={16} className={syncing ? 'spin' : ''} />
          {syncing ? 'Синхронизация...' : 'Sync Markets'}
        </button>
      </div>

      {/* Баннер ошибки */}
      {error && (
        <div className="error-banner">
          <span>Ошибка подключения к бэкенду: {error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Hero-баннер */}
      <div className="hero-banner">
        <img src={heroBanner} alt="Polymarket AI Agent" className="hero-banner__img" />
        <div className="hero-banner__overlay" />
        <div className="hero-banner__content">
          <h2 className="hero-banner__title">Polymarket AI Agent</h2>
          <p className="hero-banner__subtitle">Мониторинг рынков в реальном времени</p>
        </div>
      </div>

      {/* 4 карточки метрик */}
      {loading ? (
        <div className="metrics-skeleton">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton-card" />)}
        </div>
      ) : (
        <div className="metrics-grid">
          <MetricCard title="Total Markets" value={totalMarkets} type="number" icon={BarChart3} color="#00d4aa" />
          <MetricCard title="Avg Probability" value={avgProbability} type="percent" icon={TrendingUp} color="#06b6d4" />
          <MetricCard title="Total Volume" value={totalVolume} type="currency" icon={DollarSign} color="#8b5cf6" />
          <MetricCard title="Active Markets" value={activeMarkets} type="number" icon={Activity} color="#f59e0b" />
        </div>
      )}

      {/* Основной контент: список + pie-chart */}
      <div className="content-grid">
        {/* Панель рынков */}
        <div className="markets-panel glass-card">
          <div className="markets-panel__header">
            <h2 className="panel-title">
              <TrendingUp size={18} color="#00d4aa" />
              Рынки
            </h2>

            <div className="markets-panel__controls">
              {/* Поиск */}
              <div className="search-box">
                <Search size={14} />
                <input
                  type="text"
                  placeholder="Поиск по вопросу..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {/* Переключатель вида: таблица / карточки */}
              <div className="view-toggle">
                <button
                  className={`view-toggle__btn ${viewMode === 'table' ? 'view-toggle__btn--active' : ''}`}
                  onClick={() => setViewMode('table')}
                  title="Таблица"
                >
                  <List size={16} />
                </button>
                <button
                  className={`view-toggle__btn ${viewMode === 'cards' ? 'view-toggle__btn--active' : ''}`}
                  onClick={() => setViewMode('cards')}
                  title="Карточки с AI изображениями"
                >
                  <LayoutGrid size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* ── Вид: таблица ── */}
          {viewMode === 'table' && (
            loading ? (
              <div className="table-loading">
                {[1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton-row" />)}
              </div>
            ) : filteredMarkets.length === 0 ? (
              <div className="empty-state">
                <img src={sadGirlImg} alt="Рынки не найдены" className="empty-state__img" />
                <p className="empty-state__title">Рынки не найдены</p>
                <span className="empty-state__hint">Нажмите «Sync Markets» для загрузки данных</span>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="markets-table">
                  <thead>
                    <tr>
                      <th onClick={() => toggleSort('question')} className="sortable">
                        Вопрос <SortIcon field="question" />
                      </th>
                      <th onClick={() => toggleSort('probability')} className="sortable">
                        Вероятность <SortIcon field="probability" />
                      </th>
                      <th onClick={() => toggleSort('volume')} className="sortable">
                        Объём <SortIcon field="volume" />
                      </th>
                      <th>Дата закрытия</th>
                      <th>Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMarkets.map((market) => {
                      const prob = normProb(market);
                      const vol = normVolume(market);
                      const endDate = market.end_date
                        ? new Date(market.end_date).toLocaleDateString('ru-RU')
                        : '—';
                      return (
                        <tr key={market.id} className="table-row">
                          <td className="td-question">
                            <span className="question-text">{market.question}</span>
                          </td>
                          <td className="td-prob">
                            <ProbabilityRing probability={prob} size={40} />
                          </td>
                          <td className="td-volume">
                            {vol >= 1_000_000 ? `$${(vol / 1_000_000).toFixed(2)}M`
                              : vol >= 1_000 ? `$${(vol / 1_000).toFixed(1)}K`
                              : `$${vol}`}
                          </td>
                          <td className="td-date">
                            <Calendar size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                            {endDate}
                          </td>
                          <td className="td-actions">
                            <button className="btn-analyze" onClick={() => handleAnalyze(market)}>
                              <Bot size={13} />
                              Analyze
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* ── Вид: карточки с AI изображениями ── */}
          {viewMode === 'cards' && (
            loading ? (
              <div className="cards-skeleton">
                {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="skeleton-card-big" />)}
              </div>
            ) : filteredMarkets.length === 0 ? (
              <div className="empty-state">
                <img src={sadGirlImg} alt="Рынки не найдены" className="empty-state__img" />
                <p className="empty-state__title">Рынки не найдены</p>
                <span className="empty-state__hint">Нажмите «Sync Markets» для загрузки данных</span>
              </div>
            ) : (
              <div className="market-cards-grid">
                {filteredMarkets.map((market) => (
                  <MarketCard
                    key={market.id}
                    market={market}
                    onAnalyze={handleAnalyze}
                  />
                ))}
              </div>
            )
          )}
        </div>

        {/* Pie-chart */}
        {!loading && chartData.length > 0 && (
          <div className="chart-panel glass-card">
            <h2 className="panel-title">
              <BarChart3 size={18} color="#00d4aa" />
              Топ рынки по объёму
            </h2>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {chartData.map((_, index) => (
                      <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} opacity={0.85} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(13,20,33,0.95)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      color: '#e2e8f0',
                      fontSize: '0.8rem',
                    }}
                    formatter={(v) =>
                      v >= 1_000_000
                        ? [`$${(v / 1_000_000).toFixed(2)}M`, 'Объём']
                        : [`$${(v / 1_000).toFixed(1)}K`, 'Объём']
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-legend">
              {chartData.map((entry, i) => (
                <div key={i} className="legend-item">
                  <span className="legend-dot" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  <span className="legend-label">{entry.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Модальное окно AI анализа */}
      {selectedMarket && (
        <AnalysisModal
          market={selectedMarket}
          analysis={analyzing ? null : analysis}
          onClose={() => { setSelectedMarket(null); setAnalysis(null); }}
        />
      )}
    </div>
  );
}
