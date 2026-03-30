import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { TagInput } from '@/components/common/TagInput';

interface StrategyRunFormProps {
  initialData?: {
    name?: string;
    instrument?: string;
    timeframe?: string;
    account_type?: string;
    start_date?: string;
    end_date?: string;
    notes?: string;
    status?: string;
    tags?: string[];
    template?: string;
  };
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

export function StrategyRunForm({
  initialData,
  onSubmit,
  onCancel,
  loading,
}: StrategyRunFormProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [instrument, setInstrument] = useState(initialData?.instrument || '');
  const [timeframe, setTimeframe] = useState(initialData?.timeframe || '1h');
  const [accountType, setAccountType] = useState(initialData?.account_type || 'paper');
  const [startDate, setStartDate] = useState(initialData?.start_date || new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(initialData?.end_date || '');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [status, setStatus] = useState(initialData?.status || 'active');
  const [tags, setTags] = useState<string[]>(initialData?.tags || []);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !instrument.trim()) {
      setError('Name and instrument are required');
      return;
    }

    await onSubmit({
      name: name.trim(),
      instrument: instrument.trim().toUpperCase(),
      timeframe,
      account_type: accountType,
      start_date: startDate,
      end_date: endDate || null,
      notes: notes || null,
      status,
      tags: tags.length > 0 ? tags : null,
      template: initialData?.template || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Strategy Name *</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., BTC Mean Reversion"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="instrument">Instrument *</Label>
          <Input
            id="instrument"
            value={instrument}
            onChange={(e) => setInstrument(e.target.value)}
            placeholder="e.g., BTC, ETH, AAPL"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="timeframe">Timeframe</Label>
          <Select id="timeframe" value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
            <option value="1m">1 minute</option>
            <option value="5m">5 minutes</option>
            <option value="15m">15 minutes</option>
            <option value="1h">1 hour</option>
            <option value="4h">4 hours</option>
            <option value="1d">1 day</option>
            <option value="1w">1 week</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="accountType">Account Type</Label>
          <Select id="accountType" value={accountType} onChange={(e) => setAccountType(e.target.value)}>
            <option value="paper">Paper</option>
            <option value="demo">Demo</option>
            <option value="live">Live</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Tags</Label>
        <TagInput tags={tags} onChange={setTags} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Strategy description, rules, etc."
          rows={4}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : initialData ? 'Update' : 'Create'}
        </Button>
      </div>
    </form>
  );
}
