import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/api/client';

interface DiaryFormProps {
  runId: number;
  onSave: () => void;
  onCancel: () => void;
}

const EMOTIONS = ['fear', 'greed', 'boredom', 'confidence', 'anxiety', 'calm'];

export function DiaryForm({ runId, onSave, onCancel }: DiaryFormProps) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [riskDiscipline, setRiskDiscipline] = useState(3);
  const [emotion, setEmotion] = useState('calm');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      await api.createDiary(runId, {
        date,
        risk_discipline: riskDiscipline,
        emotion,
        notes: notes || null,
      });
      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="diaryDate">Date</Label>
        <Input
          id="diaryDate"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label>Risk Discipline: {riskDiscipline}/5</Label>
        <input
          type="range"
          min={1}
          max={5}
          value={riskDiscipline}
          onChange={(e) => setRiskDiscipline(parseInt(e.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Poor</span>
          <span>Excellent</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="emotion">Emotion</Label>
        <Select id="emotion" value={emotion} onChange={(e) => setEmotion(e.target.value)}>
          {EMOTIONS.map((em) => (
            <option key={em} value={em}>
              {em.charAt(0).toUpperCase() + em.slice(1)}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="diaryNotes">Notes</Label>
        <Textarea
          id="diaryNotes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How did you feel today? Any observations?"
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Entry'}
        </Button>
      </div>
    </form>
  );
}
