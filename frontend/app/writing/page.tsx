'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { api, WritingPrompt, WritingResult } from '@/lib/api';
import ScoreChart from '@/components/ScoreChart';
import { Loader2, Clock, FileText, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';

export default function WritingPage() {
  const router = useRouter();
  const { isAuthenticated } = useStore();
  
  const [step, setStep] = useState<'select' | 'write' | 'result'>('select');
  const [taskType, setTaskType] = useState<'task1' | 'task2' | null>(null);
  const [prompt, setPrompt] = useState<WritingPrompt | null>(null);
  const [response, setResponse] = useState('');
  const [result, setResult] = useState<WritingResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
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

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const wordCount = response.trim() ? response.trim().split(/\s+/).length : 0;

  const handleSelectTask = async (type: 'task1' | 'task2') => {
    setTaskType(type);
    setIsLoading(true);
    setError('');

    try {
      const promptData = await api.getWritingPrompt(type);
      setPrompt(promptData);
      setTimeRemaining(type === 'task1' ? 20 * 60 : 40 * 60);
      setStep('write');
      setTimerActive(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load prompt');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!prompt || !taskType) return;

    const minWords = taskType === 'task1' ? 150 : 250;
    if (wordCount < minWords * 0.5) {
      setError(`Please write at least ${Math.floor(minWords * 0.5)} words`);
      return;
    }

    setIsLoading(true);
    setError('');
    setTimerActive(false);

    try {
      const resultData = await api.submitWriting({
        task_type: taskType,
        prompt: prompt.prompt,
        response,
      });
      setResult(resultData);
      setStep('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setStep('select');
    setTaskType(null);
    setPrompt(null);
    setResponse('');
    setResult(null);
    setError('');
    setTimerActive(false);
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Writing Practice</h1>
          <p className="text-gray-600 mt-1">
            Practice IELTS Writing Task 1 or Task 2 with AI feedback
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* Step: Select Task */}
        {step === 'select' && (
          <div className="grid md:grid-cols-2 gap-6">
            <TaskCard
              title="Task 1 - Report Writing"
              description="Describe visual information (graph, chart, diagram, or map) in at least 150 words within 20 minutes."
              features={['Describe trends and patterns', 'Compare data', 'Summarize key features']}
              onClick={() => handleSelectTask('task1')}
              isLoading={isLoading && taskType === 'task1'}
            />
            <TaskCard
              title="Task 2 - Essay Writing"
              description="Write an essay responding to a point of view, argument, or problem in at least 250 words within 40 minutes."
              features={['Present arguments', 'Give opinions', 'Support with examples']}
              onClick={() => handleSelectTask('task2')}
              isLoading={isLoading && taskType === 'task2'}
            />
          </div>
        )}

        {/* Step: Write */}
        {step === 'write' && prompt && (
          <div className="space-y-6">
            {/* Timer and Word Count */}
            <div className="flex justify-between items-center bg-white rounded-lg shadow p-4">
              <div className="flex items-center gap-2">
                <Clock className={`w-5 h-5 ${timeRemaining < 300 ? 'text-red-500' : 'text-blue-600'}`} />
                <span className={`font-mono text-lg ${timeRemaining < 300 ? 'text-red-500' : ''}`}>
                  {formatTime(timeRemaining)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-gray-600" />
                <span className={`font-medium ${wordCount >= (taskType === 'task1' ? 150 : 250) ? 'text-green-600' : 'text-gray-600'}`}>
                  {wordCount} words
                </span>
                <span className="text-gray-400">
                  (min: {taskType === 'task1' ? 150 : 250})
                </span>
              </div>
            </div>

            {/* Prompt */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold text-gray-900 mb-2">
                {taskType === 'task1' ? 'Task 1' : 'Task 2'} Prompt
              </h3>
              <p className="text-gray-700 whitespace-pre-wrap">{prompt.prompt}</p>
            </div>

            {/* Response Area */}
            <div className="bg-white rounded-lg shadow p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Response
              </label>
              <textarea
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                className="w-full h-96 px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Start writing your response here..."
              />
            </div>

            {/* Actions */}
            <div className="flex justify-between">
              <button
                onClick={handleReset}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={isLoading || wordCount < 50}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Grading...
                  </>
                ) : (
                  'Submit for Grading'
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step: Result */}
        {step === 'result' && result && (
          <div className="space-y-6">
            {/* Score Overview */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold">Your Score</h3>
                <div className="flex items-center gap-2">
                  <span className="text-4xl font-bold text-blue-600">{result.overall_score}</span>
                  <span className="text-gray-500">/ 9.0</span>
                </div>
              </div>

              <ScoreChart
                data={[
                  { name: 'Task Achievement', score: result.task_achievement || result.task_response || 0 },
                  { name: 'Coherence', score: result.coherence_cohesion },
                  { name: 'Lexical', score: result.lexical_resource },
                  { name: 'Grammar', score: result.grammatical_accuracy },
                ]}
              />
            </div>

            {/* Detailed Scores */}
            <div className="grid md:grid-cols-4 gap-4">
              <ScoreCard label="Task Achievement" score={result.task_achievement || result.task_response || 0} />
              <ScoreCard label="Coherence & Cohesion" score={result.coherence_cohesion} />
              <ScoreCard label="Lexical Resource" score={result.lexical_resource} />
              <ScoreCard label="Grammar" score={result.grammatical_accuracy} />
            </div>

            {/* Feedback */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Detailed Feedback</h3>
              <p className="text-gray-700">{result.feedback}</p>
            </div>

            {/* Strengths & Improvements */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-green-50 rounded-lg p-6">
                <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Strengths
                </h3>
                <ul className="space-y-2">
                  {result.strengths.map((strength, i) => (
                    <li key={i} className="text-green-700 flex items-start gap-2">
                      <span>•</span>
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-orange-50 rounded-lg p-6">
                <h3 className="font-semibold text-orange-800 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Areas for Improvement
                </h3>
                <ul className="space-y-2">
                  {result.improvements.map((improvement, i) => (
                    <li key={i} className="text-orange-700 flex items-start gap-2">
                      <span>•</span>
                      <span>{improvement}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Sample Corrections */}
            {result.sample_corrections.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="font-semibold text-gray-900 mb-3">Sample Corrections</h3>
                <ul className="space-y-2">
                  {result.sample_corrections.map((correction, i) => (
                    <li key={i} className="text-gray-700 bg-gray-50 p-3 rounded">
                      {correction}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-center">
              <button
                onClick={handleReset}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
              >
                <RefreshCw className="w-5 h-5" />
                Practice Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TaskCard({
  title,
  description,
  features,
  onClick,
  isLoading,
}: {
  title: string;
  description: string;
  features: string[];
  onClick: () => void;
  isLoading: boolean;
}) {
  return (
    <div className="bg-white rounded-lg shadow p-6 flex flex-col">
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 mb-4">{description}</p>
      <ul className="space-y-2 mb-6 flex-grow">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2 text-gray-700">
            <CheckCircle className="w-4 h-4 text-green-500" />
            {feature}
          </li>
        ))}
      </ul>
      <button
        onClick={onClick}
        disabled={isLoading}
        className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading...
          </>
        ) : (
          'Start Practice'
        )}
      </button>
    </div>
  );
}

function ScoreCard({ label, score }: { label: string; score: number }) {
  return (
    <div className="bg-white rounded-lg shadow p-4 text-center">
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className="text-2xl font-bold text-blue-600">{score}</p>
    </div>
  );
}
