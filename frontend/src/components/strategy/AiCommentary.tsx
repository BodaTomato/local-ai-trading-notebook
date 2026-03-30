import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { api } from '@/api/client';
import { Bot, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

interface AiCommentaryProps {
  runId: number;
}

export function AiCommentary({ runId }: AiCommentaryProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    api.getAiReviews(runId).then(setReviews).catch(() => {});
  }, [runId]);

  const generate = async () => {
    setGenerating(true);
    setError('');
    try {
      const review = await api.generateAiReview(runId);
      setReviews((prev) => [review, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate review');
    } finally {
      setGenerating(false);
    }
  };

  const latest = reviews[0];

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Bot className="h-5 w-5" />
            AI Commentary
          </CardTitle>
          <div className="flex gap-2">
            <Button size="sm" onClick={generate} disabled={generating}>
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  Generating...
                </>
              ) : (
                'Generate Review'
              )}
            </Button>
            {latest && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="rounded-md bg-yellow-50 dark:bg-yellow-900/20 p-3 text-sm text-yellow-700 dark:text-yellow-300 mb-4">
            {error}
          </div>
        )}

        {!latest && !error && (
          <p className="text-sm text-muted-foreground">
            No AI reviews yet. Click "Generate Review" to get AI-powered analysis of your trades.
          </p>
        )}

        {latest && expanded && (
          <div className="space-y-4">
            <div className="text-xs text-muted-foreground">
              Model: {latest.model_used} | Generated: {new Date(latest.created_at).toLocaleString()}
            </div>

            {latest.summary && (
              <div>
                <h4 className="font-medium text-sm mb-1">Summary</h4>
                <p className="text-sm text-muted-foreground">{latest.summary}</p>
              </div>
            )}

            {latest.what_works && (
              <div>
                <h4 className="font-medium text-sm mb-1 text-green-600 dark:text-green-400">What Works</h4>
                <p className="text-sm text-muted-foreground">{latest.what_works}</p>
              </div>
            )}

            {latest.what_fails && (
              <div>
                <h4 className="font-medium text-sm mb-1 text-red-600 dark:text-red-400">What Needs Improvement</h4>
                <p className="text-sm text-muted-foreground">{latest.what_fails}</p>
              </div>
            )}

            {latest.risks_and_psychology && (
              <div>
                <h4 className="font-medium text-sm mb-1 text-yellow-600 dark:text-yellow-400">Risks & Psychology</h4>
                <p className="text-sm text-muted-foreground">{latest.risks_and_psychology}</p>
              </div>
            )}

            {latest.suggestions && (
              <div>
                <h4 className="font-medium text-sm mb-1 text-blue-600 dark:text-blue-400">Suggestions</h4>
                <p className="text-sm text-muted-foreground">{latest.suggestions}</p>
              </div>
            )}
          </div>
        )}

        {reviews.length > 1 && (
          <div className="mt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowHistory(!showHistory)}
            >
              {showHistory ? 'Hide History' : `Show History (${reviews.length - 1} more)`}
            </Button>

            {showHistory && (
              <div className="mt-2 space-y-4">
                {reviews.slice(1).map((review) => (
                  <div key={review.id} className="border-t pt-4">
                    <div className="text-xs text-muted-foreground mb-2">
                      {new Date(review.created_at).toLocaleString()} - {review.model_used}
                    </div>
                    <p className="text-sm">{review.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
