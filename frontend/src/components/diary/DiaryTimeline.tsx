import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';

interface DiaryTimelineProps {
  runId: number;
}

const EMOTION_COLORS: Record<string, string> = {
  fear: 'bg-purple-500',
  greed: 'bg-yellow-500',
  boredom: 'bg-gray-500',
  confidence: 'bg-green-500',
  anxiety: 'bg-orange-500',
  calm: 'bg-blue-500',
};

const EMOTION_BADGES: Record<string, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning'> = {
  fear: 'destructive',
  greed: 'warning',
  boredom: 'secondary',
  confidence: 'success',
  anxiety: 'warning',
  calm: 'default',
};

export function DiaryTimeline({ runId }: DiaryTimelineProps) {
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEntries = () => {
    api.getDiary(runId)
      .then(setEntries)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchEntries();
  }, [runId]);

  const handleDelete = async (id: number) => {
    await api.deleteDiary(id);
    fetchEntries();
  };

  if (loading) return <div className="text-center py-4">Loading diary...</div>;

  if (entries.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        No diary entries yet. Track your emotions and risk discipline over time.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => (
        <div key={entry.id} className="flex items-start gap-3 p-3 rounded-md border">
          <div className={`w-3 h-3 rounded-full mt-1.5 ${EMOTION_COLORS[entry.emotion] || 'bg-gray-400'}`} />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-medium">{new Date(entry.date).toLocaleDateString()}</span>
              <Badge variant={EMOTION_BADGES[entry.emotion] || 'secondary'}>
                {entry.emotion}
              </Badge>
              <span className="text-sm text-muted-foreground">
                Discipline: {entry.risk_discipline}/5
              </span>
            </div>
            {entry.notes && (
              <p className="text-sm text-muted-foreground">{entry.notes}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => handleDelete(entry.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}
