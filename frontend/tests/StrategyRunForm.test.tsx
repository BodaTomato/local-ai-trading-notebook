import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { StrategyRunForm } from '../src/components/strategy/StrategyRunForm';

// Mock the API client
vi.mock('../src/api/client', () => ({
  api: {
    getTags: vi.fn().mockResolvedValue([]),
  },
}));

describe('StrategyRunForm', () => {
  const mockSubmit = vi.fn().mockResolvedValue(undefined);
  const mockCancel = vi.fn();

  it('renders all form fields', () => {
    render(
      <StrategyRunForm onSubmit={mockSubmit} onCancel={mockCancel} />
    );

    expect(screen.getByLabelText(/strategy name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/instrument/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/timeframe/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/account type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/start date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/notes/i)).toBeInTheDocument();
    expect(screen.getByText('Create')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  it('shows validation error when required fields empty', async () => {
    render(
      <StrategyRunForm onSubmit={mockSubmit} onCancel={mockCancel} />
    );

    const form = screen.getByText('Create').closest('form')!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText(/name and instrument are required/i)).toBeInTheDocument();
    });
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  it('calls onCancel when cancel clicked', () => {
    render(
      <StrategyRunForm onSubmit={mockSubmit} onCancel={mockCancel} />
    );

    fireEvent.click(screen.getByText('Cancel'));
    expect(mockCancel).toHaveBeenCalled();
  });

  it('shows "Update" button when initialData provided', () => {
    render(
      <StrategyRunForm
        initialData={{ name: 'Test', instrument: 'BTC', timeframe: '1h' }}
        onSubmit={mockSubmit}
        onCancel={mockCancel}
      />
    );

    expect(screen.getByText('Update')).toBeInTheDocument();
  });

  it('pre-fills form with initial data', () => {
    render(
      <StrategyRunForm
        initialData={{ name: 'My Strategy', instrument: 'ETH', timeframe: '15m' }}
        onSubmit={mockSubmit}
        onCancel={mockCancel}
      />
    );

    expect(screen.getByDisplayValue('My Strategy')).toBeInTheDocument();
    expect(screen.getByDisplayValue('ETH')).toBeInTheDocument();
    expect(screen.getByDisplayValue('15 minutes')).toBeInTheDocument();
  });
});
