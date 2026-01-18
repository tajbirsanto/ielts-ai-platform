'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { api, WritingPrompt, WritingResult } from '@/lib/api';
import ScoreChart from '@/components/ScoreChart';
import { Loader2, Clock, FileText, CheckCircle, AlertCircle, RefreshCw, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function WritingTask1Page() {
  const router = useRouter();
  const { isAuthenticated } = useStore();
  
  const [step, setStep] = useState<'write' | 'result'>('write');
  const [prompt, setPrompt] = useState<WritingPrompt | null>(null);
  const [response, setResponse] = useState('');
  const [result, setResult] = useState<WritingResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(20 * 60); // 20 minutes
  const [timerActive, setTimerActive] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadPrompt();
  }, [isAuthenticated, router]);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerActive && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeRemaining]);

  const loadPrompt = async () => {
    try {
      const promptData = await api.getWritingPrompt('task1');
      setPrompt(promptData);
      setTimerActive(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load prompt');
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const wordCount = response.trim() ? response.trim().split(/\s+/).length : 0;

  const handleSubmit = async () => {
    if (!prompt) return;

    if (wordCount < 75) {
      setError('Please write at least 75 words');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setTimerActive(false);

    try {
      const resultData = await api.submitWriting({
        task_type: 'task1',
        prompt: prompt.prompt,
        response,
      });
      setResult(resultData);
      setStep('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewPrompt = async () => {
    setIsLoading(true);
    setResponse('');
    setResult(null);
    setStep('write');
    setTimeRemaining(20 * 60);
    setError('');
    await loadPrompt();
  };

  if (!isAuthenticated) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/writing" className="text-gray-600 hover:text-gray-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Writing Task 1</h1>
              <p className="text-gray-600">Report Writing - Describe visual information</p>
            </div>
          </div>
          <div className="text-sm text-gray-500">
            Minimum: 150 words | Time: 20 minutes
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* Writing Step */}
        {step === 'write' && prompt && (
          <div className="space-y-6">
            {/* Timer and Word Count */}
            <div className="flex justify-between items-center bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-2">
                <Clock className={`w-5 h-5 ${timeRemaining < 300 ? 'text-red-500' : 'text-blue-600'}`} />
                <span className={`font-mono text-lg ${timeRemaining < 300 ? 'text-red-500' : ''}`}>
                  {formatTime(timeRemaining)}
                </span>
                {timeRemaining < 300 && <span className="text-red-500 text-sm">(Less than 5 min!)</span>}
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-gray-600" />
                <span className={`font-medium ${wordCount >= 150 ? 'text-green-600' : 'text-gray-600'}`}>
                  {wordCount} words
                </span>
                <span className="text-gray-400">(min: 150)</span>
                {wordCount >= 150 && <CheckCircle className="w-5 h-5 text-green-500" />}
              </div>
            </div>

            {/* Task Instructions */}
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
              <h3 className="font-semibold text-blue-900 mb-2">Task 1 Instructions</h3>
              <p className="text-blue-800 text-sm">
                The graph/chart/diagram below shows... Summarize the information by selecting and 
                reporting the main features, and make comparisons where relevant.
              </p>
            </div>

            {/* Prompt */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Question</h3>
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{prompt.prompt}</p>
            </div>

            {/* Response Area */}
            <div className="bg-white rounded-lg shadow p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Response
              </label>
              <textarea
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                className="w-full h-80 px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-mono"
                placeholder="Start writing your response here...

Tips for Task 1:
• Begin with a paraphrase of the question
• Describe the overall trend or main feature
• Compare and contrast key data points
• Use appropriate linking words
• Include specific data to support your points"
              />
              <div className="mt-2 flex justify-between text-sm text-gray-500">
                <span>Word count updates automatically</span>
                <span className={wordCount < 150 ? 'text-orange-500' : 'text-green-500'}>
                  {150 - wordCount > 0 ? `${150 - wordCount} more words needed` : 'Minimum reached ✓'}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between">
              <Link
                href="/writing"
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </Link>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || wordCount < 75}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Grading with AI...
                  </>
                ) : (
                  'Submit for Grading'
                )}
              </button>
            </div>
          </div>
        )}

        {/* Result Step */}
        {step === 'result' && result && (
          <div className="space-y-6">
            {/* Score Overview */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold">Your Task 1 Score</h3>
                <div className="flex items-center gap-2">
                  <span className="text-4xl font-bold text-blue-600">{result.overall_score}</span>
                  <span className="text-gray-500">/ 9.0</span>
                </div>
              </div>

              <ScoreChart
                data={[
                  { name: 'Task Achievement', score: result.task_achievement || 0 },
                  { name: 'Coherence', score: result.coherence_cohesion },
                  { name: 'Lexical', score: result.lexical_resource },
                  { name: 'Grammar', score: result.grammatical_accuracy },
                ]}
              />
            </div>

            {/* Detailed Scores */}
            <div className="grid md:grid-cols-4 gap-4">
              <ScoreCard label="Task Achievement" score={result.task_achievement || 0} description="How well you addressed the task" />
              <ScoreCard label="Coherence & Cohesion" score={result.coherence_cohesion} description="Organization and flow" />
              <ScoreCard label="Lexical Resource" score={result.lexical_resource} description="Vocabulary range and accuracy" />
              <ScoreCard label="Grammar" score={result.grammatical_accuracy} description="Grammar range and accuracy" />
            </div>

            {/* Feedback */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Detailed Feedback</h3>
              <p className="text-gray-700 leading-relaxed">{result.feedback}</p>
            </div>

            {/* Strengths & Improvements */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-green-50 rounded-lg p-6 border border-green-100">
                <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Strengths
                </h3>
                <ul className="space-y-2">
                  {result.strengths.map((strength, i) => (
                    <li key={i} className="text-green-700 flex items-start gap-2">
                      <span className="mt-1">•</span>
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-orange-50 rounded-lg p-6 border border-orange-100">
                <h3 className="font-semibold text-orange-800 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Areas for Improvement
                </h3>
                <ul className="space-y-2">
                  {result.improvements.map((improvement, i) => (
                    <li key={i} className="text-orange-700 flex items-start gap-2">
                      <span className="mt-1">•</span>
                      <span>{improvement}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Sample Corrections */}
            {result.sample_corrections && result.sample_corrections.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="font-semibold text-gray-900 mb-3">Sample Corrections</h3>
                <ul className="space-y-3">
                  {result.sample_corrections.map((correction, i) => (
                    <li key={i} className="text-gray-700 bg-gray-50 p-3 rounded border-l-4 border-blue-500">
                      {correction}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-center gap-4">
              <Link
                href={`/results/${result.submission_id}`}
                className="px-6 py-2 border border-blue-600 text-blue-600 rounded-md hover:bg-blue-50"
              >
                View Full Report
              </Link>
              <button
                onClick={handleNewPrompt}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
              >
                <RefreshCw className="w-5 h-5" />
                Try Another Task 1
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ScoreCard({ label, score, description }: { label: string; score: number; description: string }) {
  const getScoreColor = (score: number) => {
    if (score >= 7) return 'text-green-600';
    if (score >= 5.5) return 'text-blue-600';
    if (score >= 4) return 'text-orange-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${getScoreColor(score)}`}>{score}</p>
      <p className="text-xs text-gray-500 mt-1">{description}</p>
    </div>
  );
}
