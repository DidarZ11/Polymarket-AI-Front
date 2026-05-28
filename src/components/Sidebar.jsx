import React from 'react';
import {
  LayoutDashboard,
  TrendingUp,
  BarChart3,
  Settings,
} from 'lucide-react';
import chibiImg from '../assets/Chibi_girl_holding_crystal_ball_202605282330.jpeg';
import './Sidebar.css';

// Пункты навигации сайдбара
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'markets', label: 'Markets', icon: TrendingUp },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar">
      {/* Логотип */}
      <div className="sidebar-logo">
        <img src={chibiImg} alt="Polymarket AI" className="logo-avatar" />
        <div className="logo-text">
          <span className="logo-title">Polymarket AI</span>
          <span className="logo-subtitle">Agent</span>
        </div>
      </div>

      {/* Разделитель */}
      <div className="sidebar-divider" />

      {/* Навигация */}
      <nav className="sidebar-nav">
        <p className="nav-section-label">НАВИГАЦИЯ</p>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-item ${activePage === id ? 'nav-item--active' : ''}`}
            onClick={() => onNavigate(id)}
          >
            <Icon size={18} />
            <span>{label}</span>
            {activePage === id && <div className="nav-active-indicator" />}
          </button>
        ))}
      </nav>

      {/* Нижний блок версии */}
      <div className="sidebar-footer">
        <div className="version-badge">
          <span className="version-dot" />
          <span>v1.0.0 Beta</span>
        </div>
      </div>
    </aside>
  );
}
