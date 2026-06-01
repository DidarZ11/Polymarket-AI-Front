import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Markets from './components/Markets';
import Analytics from './components/Analytics';
import './App.css';

function App() {
  const [activePage, setActivePage] = useState('dashboard');

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="main-content">
        {activePage === 'dashboard' && <Dashboard onNavigate={setActivePage} />}
        {activePage === 'markets'   && <Markets />}
        {activePage === 'analytics' && <Analytics />}
        {activePage === 'settings'  && (
          <div className="coming-soon">
            <h2>Settings — скоро</h2>
            <p>Раздел в разработке</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
