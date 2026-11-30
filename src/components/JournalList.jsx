import React, { useState, useEffect, useMemo } from 'react';
import { journalAPI } from '../services/api';
import './JournalList.css';

const JournalList = ({ refresh, onEdit }) => {
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('NEWEST');

  const visibleJournals = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return journals
      .filter(journal => {
        const matchesSearch = !query ||
          String(journal.title || '').toLowerCase().includes(query) ||
          String(journal.content || '').toLowerCase().includes(query);
        const matchesMood = selectedMood === 'ALL' || journal.sentiment === selectedMood;
        return matchesSearch && matchesMood;
      })
      .sort((first, second) => {
        const firstDate = new Date(first.date).getTime();
        const secondDate = new Date(second.date).getTime();
        const firstTimestamp = Number.isNaN(firstDate) ? 0 : firstDate;
        const secondTimestamp = Number.isNaN(secondDate) ? 0 : secondDate;
        return sortOrder === 'NEWEST'
          ? secondTimestamp - firstTimestamp
          : firstTimestamp - secondTimestamp;
      });
  }, [journals, searchQuery, selectedMood, sortOrder]);

  const fetchJournals = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await journalAPI.getAll();
      setJournals(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Failed to load journals. Please try again later.');
      console.error('Journal fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJournals();
  }, [refresh]);

  const handleDelete = async (id) => {
    if (!id || !window.confirm('Are you sure you want to delete this journal entry?')) return;

    try {
      await journalAPI.delete(id);
      setJournals(prev => prev.filter(journal => journal.id !== id));
    } catch (err) {
      const errorMessage = err.response?.data?.message ||
        'Failed to delete journal. Please try again.';
      setError(errorMessage);
      console.error('Delete error:', err);
      fetchJournals();
    }
  };

  return (
    <section className="journal-list">
      <div className="header-actions">
        <h1>My Journal Entries</h1>
      </div>

      <div className="journal-controls">
        <label className="search-control">
          <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>
          <input
            type="search"
            aria-label="Search journal entries"
            placeholder="Search your journal entries..."
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="clear-search"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
            >
              &times;
            </button>
          )}
        </label>

        <label className="journal-select-control">
          <span className="visually-hidden">Filter by mood</span>
          <select
            aria-label="Filter by mood"
            value={selectedMood}
            onChange={event => setSelectedMood(event.target.value)}
          >
            <option value="ALL">All Moods</option>
            <option value="HAPPY">😊 Happy</option>
            <option value="SAD">😢 Sad</option>
            <option value="ANGRY">😠 Angry</option>
            <option value="ANXIOUS">😰 Anxious</option>
            <option value="NEUTRAL">😐 Neutral</option>
          </select>
        </label>

        <label className="journal-select-control">
          <span className="visually-hidden">Sort journal entries</span>
          <select
            aria-label="Sort journal entries"
            value={sortOrder}
            onChange={event => setSortOrder(event.target.value)}
          >
            <option value="NEWEST">Newest First</option>
            <option value="OLDEST">Oldest First</option>
          </select>
        </label>
      </div>

      {loading && (
        <div className="loading-state">
          <p>Loading journal entries...</p>
        </div>
      )}

      {error && !loading && (
        <div className="error-state">
          <p>{error}</p>
          <button onClick={fetchJournals}>Retry</button>
        </div>
      )}

      {!loading && !error && (
        journals.length === 0 ? (
          <div className="empty-state">
            <p>No journal entries available yet.</p>
          </div>
        ) : visibleJournals.length === 0 ? (
          <div className="empty-state">
            <p>{getNoResultsMessage(searchQuery, selectedMood)}</p>
          </div>
        ) : (
          <div className="journals-container">
            {visibleJournals.map(journal => (
              <article key={journal.id} className="journal-card">
                <div className="journal-header">
                  <h3>{journal.title}</h3>
                  <span
                    className={`sentiment ${journal.sentiment?.toLowerCase() || ''}`}
                    aria-label={`${journal.sentiment || 'Unknown'} mood`}
                    title={`${journal.sentiment || 'Unknown'} mood`}
                  >
                    {getSentimentEmoji(journal.sentiment)}
                  </span>
                </div>
                <p className="journal-content">{journal.content}</p>
                <div className="journal-footer">
                  <time className="journal-date" dateTime={journal.date}>
                    {journal.date ? new Date(journal.date).toLocaleDateString() : ''}
                  </time>
                  <div className="journal-actions">
                    <button
                      className="btn-edit"
                      onClick={() => onEdit?.(journal)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(journal.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      )}
    </section>
  );
};

function getSentimentEmoji(sentiment) {
  const emojis = {
    HAPPY: '😊',
    SAD: '😢',
    ANGRY: '😠',
    ANXIOUS: '😰',
    NEUTRAL: '😐',
  };
  return emojis[sentiment] || '';
}

function getNoResultsMessage(searchQuery, selectedMood) {
  if (searchQuery.trim() && selectedMood !== 'ALL') {
    return 'No journal entries match your search and selected mood.';
  }
  if (searchQuery.trim()) {
    return 'No journal entries match your search.';
  }
  return 'No journal entries match the selected mood.';
}

export default JournalList;
