import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { journalAPI } from '../services/api';
import JournalList from './JournalList';

jest.mock('../services/api', () => ({
  journalAPI: {
    getAll: jest.fn(),
    delete: jest.fn(),
  },
}));

const entries = [
  {
    id: 'birthday-new',
    title: 'Birthday plans',
    content: 'A lovely family celebration',
    sentiment: 'HAPPY',
    date: '2025-05-12T12:00:00.000Z',
  },
  {
    id: 'birthday-old',
    title: 'Birthday memories',
    content: 'Writing about the party',
    sentiment: 'HAPPY',
    date: '2023-05-12T12:00:00.000Z',
  },
  {
    id: 'birthday-sad',
    title: 'Birthday reflection',
    content: 'A quieter day',
    sentiment: 'SAD',
    date: '2024-05-12T12:00:00.000Z',
  },
  {
    id: 'neutral-entry',
    title: 'Ordinary afternoon',
    content: 'Nothing unusual happened',
    sentiment: 'NEUTRAL',
    date: '2022-05-12T12:00:00.000Z',
  },
];

const getCardTitles = () => screen.getAllByRole('article').map(card =>
  within(card).getByRole('heading', { level: 3 }).textContent
);

describe('JournalList search, mood filter, and sorting', () => {
  beforeEach(() => {
    journalAPI.getAll.mockResolvedValue(entries);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('combines case-insensitive search and mood filtering, sorts by date, and clears search', async () => {
    const user = userEvent;
    render(<JournalList />);

    await screen.findByText('Birthday plans');
    await user.type(screen.getByRole('searchbox', { name: 'Search journal entries' }), 'bIrThDaY');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by mood' }), 'HAPPY');

    expect(getCardTitles()).toEqual(['Birthday plans', 'Birthday memories']);
    expect(screen.queryByText('Birthday reflection')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort journal entries' }), 'OLDEST');
    expect(getCardTitles()).toEqual(['Birthday memories', 'Birthday plans']);

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(getCardTitles()).toEqual(['Birthday memories', 'Birthday plans']);
  });

  test('shows a useful message when search and mood filters have no matches', async () => {
    const user = userEvent;
    render(<JournalList />);

    await screen.findByText('Birthday plans');
    await user.type(screen.getByRole('searchbox', { name: 'Search journal entries' }), 'not here');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by mood' }), 'NEUTRAL');

    expect(screen.getByText('No journal entries match your search and selected mood.')).toBeInTheDocument();
  });

  test('searches content and filters by Neutral mood', async () => {
    const user = userEvent;
    render(<JournalList />);

    await screen.findByText('Birthday plans');
    await user.type(screen.getByRole('searchbox', { name: 'Search journal entries' }), 'UNUSUAL');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by mood' }), 'NEUTRAL');

    expect(getCardTitles()).toEqual(['Ordinary afternoon']);
    expect(screen.getByTitle('NEUTRAL mood')).toHaveTextContent('😐');
  });

  test('shows the empty state when the account has no journal entries', async () => {
    journalAPI.getAll.mockResolvedValueOnce([]);
    render(<JournalList />);

    expect(await screen.findByText('No journal entries available yet.')).toBeInTheDocument();
  });
});
