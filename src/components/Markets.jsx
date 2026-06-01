import React, { useState, useEffect } from 'react';
import {
  TrendingUp, BarChart3,
  RefreshCw, Search, Bot, Calendar,
  ChevronUp, ChevronDown, LayoutGrid, List, X
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import MarketCard from './MarketCard';
import AnalysisModal from './AnalysisModal';
import { apiFetch } from '../services/api';
import sadGirlImg from '../assets/Anime_girl_sad_on_island_202605282333.jpeg';
import './Dashboard.css';

const CHART_COLORS = ['#00d4aa', '#06b6d4', '#8b5cf6', '#f59e0b', '#f87171'];
const PAGE_SIZE = 20;

// Кнопки фильтра вероятности
const PROB_FILTERS = [
  { id: 'ALL',    label: 'Все' },
  { id: 'HIGH',   label: '>60% Высокая',   color: '#00d4aa' },
  { id: 'MEDIUM', label: '40–60% Средняя', color: '#94a3b8' },
  { id: 'LOW',    label: '<40% Низкая',    color: '#f87171' },
];

// Строит URL со всеми параметрами
function buildUrl(page, sortBy, sortDir, probFilter, search) {
  const p = new URLSearchParams({ page, size: PAGE_SIZE, sortBy, sortDir });
  if (search.trim())       p.set('search', search.trim());
  if (probFilter !== 'ALL') p.set('probabilityFilter', probFilter);
  return `/api/markets?${p}`;
}

// Парсит Spring Page<T> или простой массив
function parsePage(data) {
  if (Array.isArray(data)) return { items: data, last: true, total: data.length };
  const items = data.content ?? data.markets ?? [];
  return { items, last: data.last ?? true, total: data.totalElements ?? items.length };
}

export default function Markets() {
  // ── Данные ────────────────────────────────────────────────────────────────
  const [markets, setMarkets]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [syncing, setSyncing]         = useState(false);
  const [error, setError]             = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMore, setHasMore]         = useState(true);
  const [totalElements, setTotalElements] = useState(0);

  // ── Фильтры (все идут на бэкенд) ─────────────────────────────────────────
  const [search, setSearch]           = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy]           = useState('volume');
  const [sortDir, setSortDir]         = useState('desc');
  const [probFilter, setProbFilter]   = useState('ALL');

  // ── UI ────────────────────────────────────────────────────────────────────
  const [viewMode, setViewMode]       = useState('table');
  const [selectedMarket, setSelectedMarket] = useState(null);
  const [analysis, setAnalysis]       = useState(null);
  const [analyzing, setAnalyzing]     = useState(false);

  // Debounce поиска — 150ms
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 150);
    return () => clearTimeout(t);
  }, [search]);

  // Единый эффект — перезапрашивает страницу 0 при изменении любого фильтра
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch(buildUrl(0, sortBy, sortDir, probFilter, debouncedSearch));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { items, last, total } = parsePage(await res.json());
        if (!cancelled) {
          setMarkets(items);
          setCurrentPage(0);
          setHasMore(!last);
          setTotalElements(total);
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; }; // отменяем устаревший запрос
  }, [sortBy, sortDir, probFilter, debouncedSearch]);

  // Подгрузка следующей страницы (append) — использует текущие фильтры
  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    const nextPage = currentPage + 1;
    setLoadingMore(true);
    try {
      const res = await apiFetch(buildUrl(nextPage, sortBy, sortDir, probFilter, debouncedSearch));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { items, last } = parsePage(await res.json());
      setMarkets((prev) => [...prev, ...items]);
      setCurrentPage(nextPage);
      setHasMore(!last);
    } catch (e) { setError(e.message); }
    finally { setLoadingMore(false); }
  };

  // Sync — принудительная синхронизация бэкенда, затем перезагрузка
  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await apiFetch('/api/markets/sync', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // Сбрасываем фильтры → единый эффект перезагрузит автоматически
      setSortBy('volume');
      setSortDir('desc');
      setProbFilter('ALL');
      setSearch('');
    } catch (e) { setError(e.message); }
    finally { setSyncing(false); }
  };

  // Клик по заголовку колонки — первый клик desc, повторный клик переключает
  const handleSort = (field) => {
    if (sortBy === field) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else { setSortBy(field); setSortDir('desc'); }
  };

  const SortIcon = ({ field }) => {
    if (sortBy !== field) return <ChevronUp size={14} style={{ opacity: 0.3 }} />;
    return sortDir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  // AI анализ рынка
  const handleAnalyze = async (market) => {
    setSelectedMarket(market);
    setAnalysis(null);
    setAnalyzing(true);
    try {
      const res = await apiFetch(`/api/markets/${market.id}/analyze`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setAnalysis(await res.json());
    } catch (e) { setAnalysis({ error: e.message }); }
    finally { setAnalyzing(false); }
  };

  // Нормализация (только для отображения, не для фильтрации)
  const normVol = (m) => Number(m.volume ?? m.volume_num ?? 0);
  const normProb = (m) => {
    if (m.probabilityYes != null) return Number(m.probabilityYes);
    const raw = m.probability ?? m.last_price_yes ?? 0;
    return raw > 1 ? raw : raw * 100;
  };

  // Pie-chart из текущей загруженной страницы
  const chartData = [...markets]
    .sort((a, b) => normVol(b) - normVol(a))
    .slice(0, 5)
    .map((m) => ({ name: m.question?.slice(0, 30) + '...', value: normVol(m) }));

  const isSearching = search.trim().length > 0;

  return (
    <div className="dashboard">
      {/* ── Заголовок ───────────────────────────────────────────────────── */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Markets</h1>
          <p className="dashboard-subtitle">Полный список предсказательных рынков</p>
        </div>
        <button className={`btn-sync ${syncing ? 'btn-sync--loading' : ''}`} onClick={handleSync} disabled={syncing}>
          <RefreshCw size={16} className={syncing ? 'spin' : ''} />
          {syncing ? 'Синхронизация...' : 'Sync Markets'}
        </button>
      </div>

      {error && (
        <div className="error-banner">
          <span>Ошибка: {error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* ── Контент: список + pie-chart ──────────────────────────────────── */}
      <div className="content-grid">
        <div className="markets-panel glass-card">

          {/* Шапка: поиск + переключатель вида */}
          <div className="markets-panel__header">
            <h2 className="panel-title"><TrendingUp size={18} color="#00d4aa" />Рынки</h2>
            <div className="markets-panel__controls">
              <div className={`search-box ${isSearching ? 'search-box--active' : ''}`}>
                <Search size={14} style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder="Поиск рынков..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button className="search-clear" onClick={() => setSearch('')} title="Очистить">
                    <X size={13} />
                  </button>
                )}
              </div>
              <div className="view-toggle">
                <button className={`view-toggle__btn ${viewMode === 'table' ? 'view-toggle__btn--active' : ''}`} onClick={() => setViewMode('table')} title="Таблица"><List size={16} /></button>
                <button className={`view-toggle__btn ${viewMode === 'cards' ? 'view-toggle__btn--active' : ''}`} onClick={() => setViewMode('cards')} title="Карточки"><LayoutGrid size={16} /></button>
              </div>
            </div>
          </div>

          {/* Кнопки фильтра вероятности */}
          <div className="prob-filter-bar">
            {PROB_FILTERS.map(({ id, label, color }) => (
              <button
                key={id}
                className={`prob-filter-btn ${probFilter === id ? 'prob-filter-btn--active' : ''}`}
                style={probFilter === id && color ? { color, borderColor: color, background: `${color}18` } : {}}
                onClick={() => setProbFilter(id)}
              >
                {label}
              </button>
            ))}
            {/* Индикатор активных фильтров */}
            {(probFilter !== 'ALL' || isSearching) && (
              <button
                className="prob-filter-reset"
                onClick={() => { setProbFilter('ALL'); setSearch(''); }}
                title="Сбросить все фильтры"
              >
                <X size={12} /> Сбросить
              </button>
            )}
          </div>

          {/* Skeleton */}
          {loading && (
            <div className="unified-skeleton">
              {[1,2,3,4,5,6].map((i) => (
                <div key={i} className="skeleton-item">
                  <div className="skeleton-item__img" />
                  <div className="skeleton-item__line skeleton-item__line--long" />
                  <div className="skeleton-item__line skeleton-item__line--short" />
                </div>
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading && markets.length === 0 && (
            <div className="empty-state">
              <img src={sadGirlImg} alt="Рынки не найдены" className="empty-state__img" />
              <p className="empty-state__title">Рынки не найдены</p>
              <span className="empty-state__hint">
                {isSearching || probFilter !== 'ALL'
                  ? 'Попробуйте изменить фильтры'
                  : 'Нажмите «Sync Markets» для загрузки данных'}
              </span>
            </div>
          )}

          {/* Контент — вид переключается через CSS display (без unmount) */}
          {!loading && markets.length > 0 && (
            <>
              {/* Таблица */}
              <div style={{ display: viewMode === 'table' ? 'block' : 'none' }}>
                <div className="table-wrapper">
                  <table className="markets-table">
                    <thead>
                      <tr>
                        <th className="sortable" onClick={() => handleSort('question')}>
                          Вопрос <SortIcon field="question" />
                        </th>
                        <th className="sortable" onClick={() => handleSort('probabilityYes')}>
                          Вероятность <SortIcon field="probabilityYes" />
                        </th>
                        <th className="sortable" onClick={() => handleSort('volume')}>
                          Объём <SortIcon field="volume" />
                        </th>
                        <th className="sortable" onClick={() => handleSort('endDate')}>
                          Дата закрытия <SortIcon field="endDate" />
                        </th>
                        <th>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {markets.map((market) => {
                        const prob = normProb(market);
                        const vol  = normVol(market);
                        const endDate = market.end_date ? new Date(market.end_date).toLocaleDateString('ru-RU') : '—';
                        return (
                          <tr key={market.id} className="table-row">
                            <td className="td-question">
                              <span className="question-text">{market.question}</span>
                            </td>
                            <td className="td-prob">
                              <div className="prob-bar-wrap">
                                <div
                                  className="prob-bar-fill"
                                  style={{
                                    width: `${Math.min(prob, 100)}%`,
                                    background: prob > 60 ? '#00d4aa' : prob < 40 ? '#f87171' : '#64748b',
                                  }}
                                />
                                <span className="prob-bar-label">{prob.toFixed(1)}%</span>
                              </div>
                            </td>
                            <td className="td-volume">
                              {vol >= 1_000_000 ? `$${(vol/1_000_000).toFixed(2)}M` : vol >= 1_000 ? `$${(vol/1_000).toFixed(1)}K` : `$${vol}`}
                            </td>
                            <td className="td-date">
                              <Calendar size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                              {endDate}
                            </td>
                            <td className="td-actions">
                              <button className="btn-analyze" onClick={() => handleAnalyze(market)}>
                                <Bot size={13} />Analyze
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Карточки */}
              <div className="market-cards-grid" style={{ display: viewMode === 'cards' ? 'grid' : 'none' }}>
                {markets.map((market) => (
                  <MarketCard key={market.id} market={market} onAnalyze={handleAnalyze} />
                ))}
              </div>
            </>
          )}

          {/* Загрузить ещё + счётчик */}
          {!loading && markets.length > 0 && (
            <div className="load-more-bar">
              <span className="load-more-count">
                Показано {markets.length}{totalElements > 0 && ` из ${totalElements.toLocaleString()}`}
              </span>
              {hasMore && (
                <button className="btn-load-more" onClick={handleLoadMore} disabled={loadingMore}>
                  {loadingMore
                    ? <><RefreshCw size={14} className="spin" />Загрузка...</>
                    : <>Загрузить ещё {PAGE_SIZE}</>}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pie-chart */}
        {!loading && chartData.length > 0 && (
          <div className="chart-panel glass-card">
            <h2 className="panel-title"><BarChart3 size={18} color="#00d4aa" />Топ рынки по объёму</h2>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={4} dataKey="value">
                    {chartData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} opacity={0.85} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: 'rgba(13,20,33,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#e2e8f0', fontSize: '0.8rem' }}
                    formatter={(v) => v >= 1_000_000 ? [`$${(v/1_000_000).toFixed(2)}M`, 'Объём'] : [`$${(v/1_000).toFixed(1)}K`, 'Объём']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-legend">
              {chartData.map((e, i) => (
                <div key={i} className="legend-item">
                  <span className="legend-dot" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  <span className="legend-label">{e.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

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
