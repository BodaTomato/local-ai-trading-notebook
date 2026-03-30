import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';

interface CsvImportProps {
  onImport: (trades: any[]) => Promise<void>;
  onCancel: () => void;
}

const SAMPLE_CSV = `timestamp,side,size,entry_price,exit_price,fees,tags
2024-01-15T10:30:00Z,long,1.0,42000,42500,5,"breakout"
2024-01-15T14:00:00Z,short,0.5,42800,42200,3,"mean-reversion"
2024-01-16T09:00:00Z,long,2.0,41500,,0,"swing"`;

function parseCsv(text: string): any[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const trades = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].match(/(".*?"|[^,]+)/g)?.map((v) => v.replace(/^"|"$/g, '').trim()) || [];

    const row: any = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] || '';
    });

    if (!row.timestamp || !row.side || !row.size || !row.entry_price) continue;

    trades.push({
      timestamp: row.timestamp,
      side: row.side,
      size: parseFloat(row.size),
      entry_price: parseFloat(row.entry_price),
      exit_price: row.exit_price ? parseFloat(row.exit_price) : null,
      fees: row.fees ? parseFloat(row.fees) : 0,
      tags: row.tags ? row.tags.split(';').map((t: string) => t.trim()).filter(Boolean) : null,
    });
  }

  return trades;
}

export function CsvImport({ onImport, onCancel }: CsvImportProps) {
  const [preview, setPreview] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target?.result as string;
        const parsed = parseCsv(text);
        if (parsed.length === 0) {
          setError('No valid trades found in CSV');
          return;
        }
        setPreview(parsed);
        setError('');
      } catch {
        setError('Failed to parse CSV file');
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      await onImport(preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trades_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="flex items-center gap-4">
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          onChange={handleFile}
          className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
        />
        <Button variant="outline" size="sm" onClick={downloadSample}>
          <Download className="h-4 w-4 mr-1" /> Template
        </Button>
      </div>

      {preview.length > 0 && (
        <>
          <div className="text-sm font-medium">
            Preview: {preview.length} trades to import
          </div>
          <div className="max-h-60 overflow-y-auto border rounded-md">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b">
                  <th className="text-left p-2">Timestamp</th>
                  <th className="text-left p-2">Side</th>
                  <th className="text-right p-2">Size</th>
                  <th className="text-right p-2">Entry</th>
                  <th className="text-right p-2">Exit</th>
                  <th className="text-right p-2">Fees</th>
                </tr>
              </thead>
              <tbody>
                {preview.slice(0, 20).map((trade, i) => (
                  <tr key={i} className="border-b">
                    <td className="p-2">{trade.timestamp}</td>
                    <td className="p-2">{trade.side}</td>
                    <td className="text-right p-2">{trade.size}</td>
                    <td className="text-right p-2">{trade.entry_price}</td>
                    <td className="text-right p-2">{trade.exit_price || '-'}</td>
                    <td className="text-right p-2">{trade.fees}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {preview.length > 20 && (
              <div className="p-2 text-center text-xs text-muted-foreground">
                ...and {preview.length - 20} more
              </div>
            )}
          </div>
        </>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleImport} disabled={preview.length === 0 || importing}>
          {importing ? 'Importing...' : `Import ${preview.length} Trades`}
        </Button>
      </div>
    </div>
  );
}
