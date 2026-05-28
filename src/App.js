import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import './App.css';

function App() {
  // Активная страница навигации
  const [activePage, setActivePage] = useState('dashboard');

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="main-content">
        {activePage === 'dashboard' && <Dashboard />}
        {activePage === 'markets' && <Dashboard />}
        {activePage === 'analytics' && (
          <div className="coming-soon">
            <h2>Analytics — скоро</h2>
            <p>Раздел в разработке</p>
          </div>
        )}
        {activePage === 'settings' && (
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
