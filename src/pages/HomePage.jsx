import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import WeatherWidget from '../components/WeatherWidget';
import JournalForm from '../components/JournalForm';
import JournalList from '../components/JournalList';
import SettingsPanel from '../components/SettingsPanel';
import './HomePage.css';

const HomePage = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('journals');
  const [refreshJournals, setRefreshJournals] = useState(false);
  const [editingJournal, setEditingJournal] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isAdmin = user?.roles?.includes('ADMIN');

  const handleJournalSaved = () => {
    setEditingJournal(null);
    setRefreshJournals(prev => !prev);
  };

  useEffect(() => {
    if (editingJournal) {
      document.getElementById('journal-form')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [editingJournal]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const handleNavClick = (tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="home-page">
      <header className="app-header">
        <div className="container">
          <div className="header-content">
            {/* Logo Section */}
            <div className="app-logo">
              <img
                src="/logo1.png"
                alt="Journal App Logo"
                className="logo-image"
              />
              <h1 className="logo-text">Journal App</h1>
            </div>

            {/* Mobile Menu Button */}
            <button
              className={`mobile-menu-btn ${isMobileMenuOpen ? 'active' : ''}`}
              onClick={toggleMobileMenu}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="primary-navigation"
            >
              <span className="hamburger-line"></span>
              <span className="hamburger-line"></span>
              <span className="hamburger-line"></span>
            </button>

            <div className={`header-menu ${isMobileMenuOpen ? 'mobile-open' : ''}`} id="primary-navigation">
              <nav className="app-nav" aria-label="Main navigation">
                <button
                  onClick={() => handleNavClick('journals')}
                  className={`nav-btn ${activeTab === 'journals' ? 'active' : ''}`}
                  aria-current={activeTab === 'journals' ? 'page' : undefined}
                >
                  Journals
                </button>
                {isAdmin && (
                  <button
                    onClick={() => handleNavClick('settings')}
                    className={`nav-btn ${activeTab === 'settings' ? 'active' : ''}`}
                    aria-current={activeTab === 'settings' ? 'page' : undefined}
                  >
                    Settings
                  </button>
                )}
              </nav>

              <div className="header-right">
                <div className="weather-container">
                  <WeatherWidget />
                </div>
                <div className="user-info">
                  <span className="username">Hi, {user?.userName || 'User'}</span>
                  <button onClick={logout} className="btn btn-logout">
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="container">
          <div className="main-content">
            {activeTab === 'journals' ? (
              <>
                <JournalForm
                  journal={editingJournal}
                  onSuccess={handleJournalSaved}
                  onCancel={() => setEditingJournal(null)}
                />
                <JournalList
                  refresh={refreshJournals}
                  onEdit={setEditingJournal}
                />
              </>
            ) : (
              <SettingsPanel user={user} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomePage;
