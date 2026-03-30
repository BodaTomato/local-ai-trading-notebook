import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStrategyRun } from '@/hooks/useStrategyRuns';
import { useTrades } from '@/hooks/useTrades';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TradeTable } from './TradeTable';
import { TradeForm } from './TradeForm';
import { EquityCurve } from './EquityCurve';
import { StatsPanel } from './StatsPanel';
import { AiCommentary } from './AiCommentary';
import { MarketDataWidget } from './MarketDataWidget';
import { DiaryTimeline } from '@/components/diary/DiaryTimeline';
import { DiaryForm } from '@/components/diary/DiaryForm';
import { CsvImport } from '@/components/common/CsvImport';
import { PostMortem } from '@/components/common/PostMortem';
import { StrategyRunForm } from './StrategyRunForm';
import { api } from '@/api/client';
import { ArrowLeft, Plus, Edit, Trash2, Upload, FileDown } from 'lucide-react';

export function StrategyRunDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const runId = Number(id);
  const { run, loading: runLoading, refetch: refetchRun } = useStrategyRun(runId);

  const [sideFilter, setSideFilter] = useState('');
  const filters: Record<string, string> = {};
  if (sideFilter) filters.side = sideFilter;

  const { trades, loading: tradesLoading, refetch: refetchTrades } = useTrades(runId, Object.keys(filters).length > 0 ? filters : undefined);

  const [showTradeForm, setShowTradeForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDiaryForm, setShowDiaryForm] = useState(false);
  const [showCsvImport, setShowCsvImport] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  if (runLoading) return <div className="text-center py-8">Loading...</div>;
  if (!run) return <div className="text-center py-8">Strategy run not found</div>;

  const tags = run.tags ? JSON.parse(run.tags) : [];

  const handleAddTrade = async (data: any) => {
    setSaving(true);
    try {
      await api.createTrade(runId, data);
      setShowTradeForm(false);
      refetchTrades();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTrade = async (tradeId: number) => {
    await api.deleteTrade(tradeId);
    refetchTrades();
  };

  const handleUpdateRun = async (data: any) => {
    setSaving(true);
    try {
      await api.updateStrategyRun(runId, data);
      setShowEditForm(false);
      refetchRun();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRun = async () => {
    if (confirm('Are you sure you want to delete this strategy run?')) {
      await api.deleteStrategyRun(runId);
      navigate('/');
    }
  };

  const handleCsvImport = async (importedTrades: any[]) => {
    await api.importTrades(runId, importedTrades);
    setShowCsvImport(false);
    refetchTrades();
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const blob = await api.exportPdf(runId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${run.name.replace(/[^a-zA-Z0-9_-]/g, '_')}_report.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="mb-2">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <h1 className="text-2xl font-bold">{run.name}</h1>
          <div className="flex items-center gap-2 mt-1 text-muted-foreground">
            <span>{run.instrument}</span>
            <span>-</span>
            <span>{run.timeframe}</span>
            <Badge variant={run.status === 'active' ? 'success' : 'secondary'}>
              {run.status}
            </Badge>
            {run.template && <Badge variant="outline">{run.template}</Badge>}
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {tags.map((tag: string) => (
                <Badge key={tag} variant="outline">{tag}</Badge>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={exportingPdf}>
            <FileDown className="h-4 w-4 mr-1" /> {exportingPdf ? 'Exporting...' : 'Export PDF'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowEditForm(true)}>
            <Edit className="h-4 w-4 mr-1" /> Edit
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDeleteRun}>
            <Trash2 className="h-4 w-4 mr-1" /> Delete
          </Button>
        </div>
      </div>

      {run.notes && (
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{run.notes}</p>
          </CardContent>
        </Card>
      )}

      {/* Charts and Stats row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <EquityCurve runId={runId} />
        </div>
        <div>
          <StatsPanel runId={runId} />
        </div>
      </div>

      {/* Market Data */}
      <MarketDataWidget instrument={run.instrument} />

      {/* AI Commentary */}
      <AiCommentary runId={runId} />

      {/* Post Mortem */}
      <PostMortem runId={runId} />

      {/* Trade Table */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Trades</CardTitle>
            <div className="flex gap-2">
              <Select value={sideFilter} onChange={(e) => setSideFilter(e.target.value)} className="w-32">
                <option value="">All sides</option>
                <option value="long">Long</option>
                <option value="short">Short</option>
              </Select>
              <Button size="sm" variant="outline" onClick={() => setShowCsvImport(true)}>
                <Upload className="h-4 w-4 mr-1" /> Import CSV
              </Button>
              <Button size="sm" onClick={() => setShowTradeForm(true)}>
                <Plus className="h-4 w-4 mr-1" /> Add Trade
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {tradesLoading ? (
            <div className="text-center py-4">Loading trades...</div>
          ) : (
            <TradeTable trades={trades} onDelete={handleDeleteTrade} />
          )}
        </CardContent>
      </Card>

      {/* Diary */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Risk & Emotion Diary</CardTitle>
            <Button size="sm" onClick={() => setShowDiaryForm(true)}>
              <Plus className="h-4 w-4 mr-1" /> Add Entry
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <DiaryTimeline runId={runId} />
        </CardContent>
      </Card>

      {/* Dialogs */}
      <Dialog open={showTradeForm} onOpenChange={setShowTradeForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Trade</DialogTitle>
          </DialogHeader>
          <TradeForm
            onSubmit={handleAddTrade}
            onCancel={() => setShowTradeForm(false)}
            loading={saving}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Strategy Run</DialogTitle>
          </DialogHeader>
          <StrategyRunForm
            initialData={{ ...run, tags }}
            onSubmit={handleUpdateRun}
            onCancel={() => setShowEditForm(false)}
            loading={saving}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showDiaryForm} onOpenChange={setShowDiaryForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Diary Entry</DialogTitle>
          </DialogHeader>
          <DiaryForm
            runId={runId}
            onSave={() => {
              setShowDiaryForm(false);
            }}
            onCancel={() => setShowDiaryForm(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showCsvImport} onOpenChange={setShowCsvImport}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import Trades from CSV</DialogTitle>
          </DialogHeader>
          <CsvImport onImport={handleCsvImport} onCancel={() => setShowCsvImport(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
