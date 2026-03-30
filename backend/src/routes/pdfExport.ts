import { Router, Request, Response } from 'express';
import PDFDocument from 'pdfkit';
import { getDb } from '../db/connection';
import { computeStats } from '../services/stats';
import { Trade, StrategyRun, AiCommentary, DiaryEntry } from '../types';

const router = Router();

const COLORS: Record<string, string> = {
  primary: '#1a1a2e',
  secondary: '#16213e',
  accent: '#0f3460',
  green: '#22c55e',
  red: '#ef4444',
  muted: '#6b7280',
  border: '#d1d5db',
  lightBg: '#f9fafb',
};

function formatCurrency(value: number | null): string {
  if (value === null) return '-';
  const prefix = value >= 0 ? '$' : '-$';
  return `${prefix}${Math.abs(value).toFixed(2)}`;
}

function drawSectionHeader(doc: PDFKit.PDFDocument, title: string) {
  doc.moveDown(0.5);
  doc
    .fontSize(14)
    .font('Helvetica-Bold')
    .fillColor(COLORS.primary)
    .text(title);
  doc
    .moveDown(0.2)
    .strokeColor(COLORS.accent)
    .lineWidth(1.5)
    .moveTo(doc.x, doc.y)
    .lineTo(doc.x + 500, doc.y)
    .stroke();
  doc.moveDown(0.4);
}

interface TableColumn {
  header: string;
  width: number;
  align?: 'left' | 'right' | 'center';
}

function drawTable(
  doc: PDFKit.PDFDocument,
  columns: TableColumn[],
  rows: string[][],
  options?: { colorColumn?: number }
) {
  const startX = doc.x;
  const tableWidth = columns.reduce((sum, col) => sum + col.width, 0);
  const rowHeight = 20;

  // Check if we need a new page for at least the header + a few rows
  if (doc.y + rowHeight * 3 > doc.page.height - 60) {
    doc.addPage();
  }

  // Header background
  doc
    .rect(startX, doc.y, tableWidth, rowHeight)
    .fill(COLORS.accent);

  // Header text
  let xPos = startX;
  for (const col of columns) {
    doc
      .fontSize(8)
      .font('Helvetica-Bold')
      .fillColor('#ffffff')
      .text(col.header, xPos + 4, doc.y + 5, {
        width: col.width - 8,
        align: col.align || 'left',
      });
    xPos += col.width;
  }

  doc.y += rowHeight;

  // Data rows
  for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
    const row = rows[rowIdx];

    // Check page break
    if (doc.y + rowHeight > doc.page.height - 60) {
      doc.addPage();
      // Re-draw header on new page
      doc
        .rect(startX, doc.y, tableWidth, rowHeight)
        .fill(COLORS.accent);
      xPos = startX;
      for (const col of columns) {
        doc
          .fontSize(8)
          .font('Helvetica-Bold')
          .fillColor('#ffffff')
          .text(col.header, xPos + 4, doc.y + 5, {
            width: col.width - 8,
            align: col.align || 'left',
          });
        xPos += col.width;
      }
      doc.y += rowHeight;
    }

    // Alternate row background
    if (rowIdx % 2 === 0) {
      doc
        .rect(startX, doc.y, tableWidth, rowHeight)
        .fill(COLORS.lightBg);
    }

    // Row border
    doc
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .moveTo(startX, doc.y + rowHeight)
      .lineTo(startX + tableWidth, doc.y + rowHeight)
      .stroke();

    xPos = startX;
    for (let colIdx = 0; colIdx < columns.length; colIdx++) {
      const col = columns[colIdx];
      const cellValue = row[colIdx] || '';

      // Color PnL values
      let textColor = COLORS.primary;
      if (options?.colorColumn === colIdx && cellValue !== '-') {
        const numVal = parseFloat(cellValue.replace(/[$,]/g, ''));
        if (!isNaN(numVal)) {
          textColor = numVal >= 0 ? COLORS.green : COLORS.red;
        }
      }

      doc
        .fontSize(7.5)
        .font('Helvetica')
        .fillColor(textColor)
        .text(cellValue, xPos + 4, doc.y + 5, {
          width: col.width - 8,
          align: col.align || 'left',
        });
      xPos += col.width;
    }

    doc.y += rowHeight;
  }

  doc.moveDown(0.3);
}

// GET /api/strategy-runs/:id/export-pdf
router.get('/:id/export-pdf', (req: Request, res: Response) => {
  const db = getDb();

  const run = db
    .prepare('SELECT * FROM strategy_runs WHERE id = ?')
    .get(Number(req.params.id)) as StrategyRun | undefined;

  if (!run) {
    res.status(404).json({ error: 'Not found', message: 'Strategy run not found' });
    return;
  }

  const trades = db
    .prepare('SELECT * FROM trades WHERE strategy_run_id = ? ORDER BY timestamp ASC')
    .all(Number(req.params.id)) as Trade[];

  const stats = computeStats(trades);

  const latestCommentary = (db
    .prepare(
      'SELECT * FROM ai_commentaries WHERE strategy_run_id = ? ORDER BY created_at DESC LIMIT 1'
    )
    .get(Number(req.params.id)) as AiCommentary | undefined) || null;

  const diaryEntries = db
    .prepare('SELECT * FROM diary_entries WHERE strategy_run_id = ? ORDER BY date DESC')
    .all(Number(req.params.id)) as DiaryEntry[];

  // Build PDF
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 50, bottom: 50, left: 50, right: 50 },
    info: {
      Title: `Strategy Report - ${run.name}`,
      Author: 'Local AI Trading Notebook',
    },
  });

  // Set response headers
  const safeFileName = run.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}_report.pdf"`);

  doc.pipe(res);

  // === TITLE ===
  doc
    .fontSize(22)
    .font('Helvetica-Bold')
    .fillColor(COLORS.primary)
    .text('Strategy Run Report', { align: 'center' });
  doc
    .fontSize(16)
    .font('Helvetica')
    .fillColor(COLORS.secondary)
    .text(run.name, { align: 'center' });
  doc
    .moveDown(0.3)
    .fontSize(9)
    .fillColor(COLORS.muted)
    .text(`Generated: ${new Date().toISOString().split('T')[0]}`, { align: 'center' });

  doc
    .moveDown(0.5)
    .strokeColor(COLORS.accent)
    .lineWidth(2)
    .moveTo(50, doc.y)
    .lineTo(545, doc.y)
    .stroke();

  // === STRATEGY OVERVIEW ===
  drawSectionHeader(doc, 'Strategy Overview');

  const tags = run.tags ? JSON.parse(run.tags).join(', ') : 'None';
  const overviewData: [string, string][] = [
    ['Instrument', run.instrument],
    ['Timeframe', run.timeframe],
    ['Account Type', run.account_type],
    ['Status', run.status.charAt(0).toUpperCase() + run.status.slice(1)],
    ['Period', `${run.start_date} to ${run.end_date || 'Ongoing'}`],
    ['Tags', tags],
    ['Template', run.template || 'Custom'],
  ];

  for (const [label, value] of overviewData) {
    doc
      .fontSize(9)
      .font('Helvetica-Bold')
      .fillColor(COLORS.secondary)
      .text(`${label}: `, { continued: true })
      .font('Helvetica')
      .fillColor(COLORS.primary)
      .text(value);
  }

  if (run.notes) {
    doc.moveDown(0.3);
    doc
      .fontSize(9)
      .font('Helvetica-Bold')
      .fillColor(COLORS.secondary)
      .text('Notes:');
    doc
      .font('Helvetica')
      .fillColor(COLORS.muted)
      .text(run.notes, { width: 495 });
  }

  // === PERFORMANCE STATISTICS ===
  drawSectionHeader(doc, 'Performance Statistics');

  const pnlColor = stats.totalPnl >= 0 ? COLORS.green : COLORS.red;
  const statsColumns: TableColumn[] = [
    { header: 'Metric', width: 250 },
    { header: 'Value', width: 250, align: 'right' },
  ];

  const statsRows: string[][] = [
    ['Total Trades', String(stats.tradeCount)],
    ['Closed Trades', String(stats.closedTrades)],
    ['Open Trades', String(stats.openTrades)],
    ['Win Rate', `${stats.winRate}%`],
    ['Total PnL', formatCurrency(stats.totalPnl)],
    ['Average PnL', formatCurrency(stats.avgPnl)],
    ['Best Trade', formatCurrency(stats.bestTrade)],
    ['Worst Trade', formatCurrency(stats.worstTrade)],
    ['Max Drawdown', formatCurrency(stats.maxDrawdown)],
    ['Avg Position Size', String(stats.avgPositionSize)],
  ];

  drawTable(doc, statsColumns, statsRows, { colorColumn: 1 });

  // Highlight total PnL
  doc
    .moveDown(0.2)
    .fontSize(12)
    .font('Helvetica-Bold')
    .fillColor(pnlColor)
    .text(`Total PnL: ${formatCurrency(stats.totalPnl)}`, { align: 'center' });

  // === TRADE LOG ===
  drawSectionHeader(doc, 'Trade Log');

  if (trades.length === 0) {
    doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor(COLORS.muted)
      .text('No trades recorded.');
  } else {
    doc
      .fontSize(9)
      .font('Helvetica')
      .fillColor(COLORS.muted)
      .text(`${trades.length} trade${trades.length !== 1 ? 's' : ''} recorded.`);
    doc.moveDown(0.3);

    const tradeColumns: TableColumn[] = [
      { header: 'Timestamp', width: 105 },
      { header: 'Side', width: 45 },
      { header: 'Size', width: 50, align: 'right' },
      { header: 'Entry', width: 70, align: 'right' },
      { header: 'Exit', width: 70, align: 'right' },
      { header: 'Fees', width: 55, align: 'right' },
      { header: 'PnL', width: 75, align: 'right' },
    ];

    const tradeRows = trades.map((t) => [
      t.timestamp,
      t.side.toUpperCase(),
      String(t.size),
      `$${t.entry_price}`,
      t.exit_price !== null ? `$${t.exit_price}` : 'Open',
      `$${t.fees.toFixed(2)}`,
      formatCurrency(t.pnl),
    ]);

    drawTable(doc, tradeColumns, tradeRows, { colorColumn: 6 });
  }

  // === AI COMMENTARY ===
  if (latestCommentary) {
    drawSectionHeader(doc, 'AI Commentary');

    doc
      .fontSize(8)
      .font('Helvetica')
      .fillColor(COLORS.muted)
      .text(
        `Model: ${latestCommentary.model_used || 'Unknown'} | Generated: ${latestCommentary.created_at}`
      );
    doc.moveDown(0.3);

    const commentarySections: [string, string | null][] = [
      ['Summary', latestCommentary.summary],
      ['What Works', latestCommentary.what_works],
      ['What Needs Improvement', latestCommentary.what_fails],
      ['Risks & Psychology', latestCommentary.risks_and_psychology],
      ['Suggestions', latestCommentary.suggestions],
    ];

    for (const [title, content] of commentarySections) {
      if (!content) continue;

      // Page break check
      if (doc.y + 60 > doc.page.height - 60) {
        doc.addPage();
      }

      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor(COLORS.secondary)
        .text(title);
      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor(COLORS.primary)
        .text(content, { width: 495 });
      doc.moveDown(0.4);
    }
  }

  // === DIARY ENTRIES ===
  if (diaryEntries.length > 0) {
    drawSectionHeader(doc, 'Risk & Emotion Diary');

    const diaryColumns: TableColumn[] = [
      { header: 'Date', width: 90 },
      { header: 'Risk Discipline', width: 90, align: 'center' },
      { header: 'Emotion', width: 90, align: 'center' },
      { header: 'Notes', width: 230 },
    ];

    const diaryRows = diaryEntries.map((d) => [
      d.date,
      `${d.risk_discipline}/5`,
      d.emotion,
      d.notes || '',
    ]);

    drawTable(doc, diaryColumns, diaryRows);
  }

  // === FOOTER / DISCLAIMER ===
  // Ensure we have space for the disclaimer
  if (doc.y + 60 > doc.page.height - 60) {
    doc.addPage();
  }

  doc.moveDown(1);
  doc
    .strokeColor(COLORS.border)
    .lineWidth(0.5)
    .moveTo(50, doc.y)
    .lineTo(545, doc.y)
    .stroke();
  doc.moveDown(0.5);
  doc
    .fontSize(8)
    .font('Helvetica')
    .fillColor(COLORS.muted)
    .text(
      'This report is for educational purposes only. Not financial advice.',
      { align: 'center' }
    );
  doc
    .fontSize(7)
    .text('Generated by Local AI Trading Notebook', { align: 'center' });

  doc.end();
});

export default router;
