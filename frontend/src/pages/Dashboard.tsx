import { useState } from 'react';
import { useStrategyRuns } from '@/hooks/useStrategyRuns';
import { StrategyRunCard } from '@/components/dashboard/StrategyRunCard';
import { StrategyRunForm } from '@/components/strategy/StrategyRunForm';
import { TemplateSelector } from '@/components/templates/TemplateSelector';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { api } from '@/api/client';
import { Plus, Tag } from 'lucide-react';
import { useEffect } from 'react';
import { formatCurrency, formatPercent } from '@/lib/utils';

export function Dashboard() {
  const { runs, loading, error, refetch } = useStrategyRuns();
  const [showForm, setShowForm] = useState(false);
  const [templateData, setTemplateData] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [tagsSummary, setTagsSummary] = useState<any[]>([]);
  const [showTags, setShowTags] = useState(false);

  useEffect(() => {
    api.getTagsSummary().then(setTagsSummary).catch(() => {});
  }, []);

  const handleCreate = async (data: any) => {
    setSaving(true);
    try {
      await api.createStrategyRun(data);
      setShowForm(false);
      setTemplateData(null);
      refetch();
    } finally {
      setSaving(false);
    }
  };

  const handleTemplateSelect = (template: any) => {
    setTemplateData({
      name: '',
      instrument: '',
      timeframe: template.timeframe,
      tags: template.tags,
      notes: template.notes,
      template: template.name,
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowTags(!showTags)}>
            <Tag className="h-4 w-4 mr-1" /> Tags Summary
          </Button>
          <Button onClick={() => { setTemplateData(null); setShowForm(true); }}>
            <Plus className="h-4 w-4 mr-1" /> New Strategy Run
          </Button>
        </div>
      </div>

      {showTags && tagsSummary.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">PnL by Tag</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {tagsSummary.map((ts) => (
                <div key={ts.tag} className="p-3 border rounded-md">
                  <Badge variant="outline" className="mb-2">{ts.tag}</Badge>
                  <div className={`text-lg font-bold ${ts.totalPnl >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {formatCurrency(ts.totalPnl)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {ts.tradeCount} trades | {formatPercent(ts.winRate)} win rate
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <TemplateSelector onSelect={handleTemplateSelect} />

      {loading && <div className="text-center py-8">Loading...</div>}
      {error && <div className="text-center py-8 text-red-500">{error}</div>}

      {!loading && runs.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              No strategy runs yet. Create one to get started!
            </p>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-1" /> Create Strategy Run
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {runs.map((run) => (
          <StrategyRunCard key={run.id} run={run} />
        ))}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {templateData?.template ? `New ${templateData.template} Strategy` : 'New Strategy Run'}
            </DialogTitle>
          </DialogHeader>
          <StrategyRunForm
            initialData={templateData || undefined}
            onSubmit={handleCreate}
            onCancel={() => { setShowForm(false); setTemplateData(null); }}
            loading={saving}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
