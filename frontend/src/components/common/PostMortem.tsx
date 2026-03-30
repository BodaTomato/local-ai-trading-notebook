import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { api } from '@/api/client';
import { FileText, Copy, Check, Loader2 } from 'lucide-react';

interface PostMortemProps {
  runId: number;
}

export function PostMortem({ runId }: PostMortemProps) {
  const [markdown, setMarkdown] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    setGenerating(true);
    try {
      const result = await api.generatePostMortem(runId);
      setMarkdown(result.markdown);
      setShowModal(true);
    } catch {
      // ignore
    } finally {
      setGenerating(false);
    }
  };

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Post-Mortem Report
            </CardTitle>
            <Button size="sm" onClick={generate} disabled={generating}>
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  Generating...
                </>
              ) : (
                'Generate Post-Mortem'
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Generate a comprehensive Markdown report of this strategy run including metrics, trades, and AI commentary.
          </p>
        </CardContent>
      </Card>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle>Post-Mortem Report</DialogTitle>
              <Button size="sm" variant="outline" onClick={copyToClipboard}>
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-1" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-1" /> Copy to Clipboard
                  </>
                )}
              </Button>
            </div>
          </DialogHeader>
          <div className="overflow-y-auto max-h-[60vh]">
            <pre className="whitespace-pre-wrap text-sm font-mono bg-muted p-4 rounded-md">
              {markdown}
            </pre>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
