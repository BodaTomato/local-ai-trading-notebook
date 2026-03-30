import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { TagInput } from '@/components/common/TagInput';

interface TradeFormProps {
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

export function TradeForm({ onSubmit, onCancel, loading }: TradeFormProps) {
  const [timestamp, setTimestamp] = useState(new Date().toISOString().slice(0, 16));
  const [side, setSide] = useState('long');
  const [size, setSize] = useState('');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [fees, setFees] = useState('0');
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!size || !entryPrice) {
      setError('Size and entry price are required');
      return;
    }

    await onSubmit({
      timestamp: new Date(timestamp).toISOString(),
      side,
      size: parseFloat(size),
      entry_price: parseFloat(entryPrice),
      exit_price: exitPrice ? parseFloat(exitPrice) : null,
      fees: parseFloat(fees) || 0,
      tags: tags.length > 0 ? tags : null,
      notes: notes || null,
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
          <Label htmlFor="timestamp">Timestamp</Label>
          <Input
            id="timestamp"
            type="datetime-local"
            value={timestamp}
            onChange={(e) => setTimestamp(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="side">Side</Label>
          <Select id="side" value={side} onChange={(e) => setSide(e.target.value)}>
            <option value="long">Long</option>
            <option value="short">Short</option>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="size">Size *</Label>
          <Input
            id="size"
            type="number"
            step="any"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="1.0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="entryPrice">Entry Price *</Label>
          <Input
            id="entryPrice"
            type="number"
            step="any"
            value={entryPrice}
            onChange={(e) => setEntryPrice(e.target.value)}
            placeholder="50000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exitPrice">Exit Price</Label>
          <Input
            id="exitPrice"
            type="number"
            step="any"
            value={exitPrice}
            onChange={(e) => setExitPrice(e.target.value)}
            placeholder="Leave empty for open trade"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="fees">Fees</Label>
        <Input
          id="fees"
          type="number"
          step="any"
          value={fees}
          onChange={(e) => setFees(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label>Tags</Label>
        <TagInput tags={tags} onChange={setTags} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tradeNotes">Notes</Label>
        <Textarea
          id="tradeNotes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Trade rationale, observations..."
          rows={2}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Adding...' : 'Add Trade'}
        </Button>
      </div>
    </form>
  );
}
