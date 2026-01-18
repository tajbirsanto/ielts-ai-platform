'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useStore } from '@/lib/store';
import { api, WritingResult, SpeakingResult } from '@/lib/api';
import ScoreChart from '@/components/ScoreChart';
import { Loader2, ArrowLeft, Download, Share2, CheckCircle, AlertCircle, BookOpen, Mic, PenTool } from 'lucide-react';
import Link from 'next/link';

type ResultType = (WritingResult & { type: 'writing' }) | (SpeakingResult & { type: 'speaking' });

export default function ResultPage() {
  const router = useRouter();
  const params = useParams();
  const { isAuthenticated } = useStore();
  
  const [result, setResult] = useState<ResultType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const submissionId = params.id as string;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchResult();
  }, [isAuthenticated, router, submissionId]);

  const fetchResult = async () => {
    try {
      // Try to fetch from writing history first
      const writingHistory = await api.getWritingHistory(50);
      const writingResult = writingHistory.submissions.find(
        (s) => s.submission_id === submissionId
      );
      
      if (writingResult) {
        setResult({ ...writingResult, type: 'writing' });
        setIsLoading(false);
        return;
      }

      // If not found, try speaking history
      const speakingHistory = await api.getSpeakingHistory(50);
      const speakingResult = speakingHistory.submissions.find(
        (s) => s.submission_id === submissionId
      );
      
      if (speakingResult) {
        setResult({ ...speakingResult, type: 'speaking' });
        setIsLoading(false);
        return;
      }

      setError('Result not found');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load result');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-red-800 mb-2">Result Not Found</h2>
            <p className="text-red-600 mb-4">{error || 'The requested result could not be found.'}</p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-red-600 hover:text-red-800"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isWriting = result.type === 'writing';
  const writingResult = isWriting ? (result as WritingResult & { type: 'writing' }) : null;
  const speakingResult = !isWriting ? (result as SpeakingResult & { type: 'speaking' }) : null;

  const chartData = isWriting
    ? [
        { name: 'Task Achievement', score: writingResult?.task_achievement || writingResult?.task_response || 0 },
        { name: 'Coherence', score: writingResult?.coherence_cohesion || 0 },
        { name: 'Lexical', score: writingResult?.lexical_resource || 0 },
        { name: 'Grammar', score: writingResult?.grammatical_accuracy || 0 },
      ]
    : [
        { name: 'Fluency', score: speakingResult?.fluency_coherence || 0 },
        { name: 'Lexical', score: speakingResult?.lexical_resource || 0 },
        { name: 'Grammar', score: speakingResult?.grammatical_accuracy || 0 },
        { name: 'Pronunciation', score: speakingResult?.pronunciation || 0 },
      ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-gray-600 hover:text-gray-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <div className="flex items-center gap-3">
              {isWriting ? (
                <PenTool className="w-8 h-8 text-blue-600" />
              ) : (
                <Mic className="w-8 h-8 text-green-600" />
              )}
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {isWriting ? 'Writing' : 'Speaking'} Test Result
                </h1>
                <p className="text-gray-600">
                  {isWriting 
                    ? `Task ${writingResult?.task_type === 'task1' ? '1' : '2'}`
                    : `Part ${speakingResult?.part}`
                  }
                </p>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md">
              <Share2 className="w-5 h-5" />
            </button>
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md">
              <Download className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Overall Score Card */}
        <div className={`rounded-lg shadow-lg p-8 mb-6 ${isWriting ? 'bg-gradient-to-r from-blue-600 to-blue-700' : 'bg-gradient-to-r from-green-600 to-green-700'} text-white`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 mb-1">Overall Band Score</p>
              <div className="flex items-baseline gap-2">
                <span className="text-6xl font-bold">{result.overall_score}</span>
                <span className="text-2xl text-white/80">/ 9.0</span>
              </div>
              <p className="mt-2 text-white/80">
                {getBandDescription(result.overall_score)}
              </p>
            </div>
            <div className="text-right">
              <BookOpen className="w-16 h-16 text-white/30" />
            </div>
          </div>
        </div>

        {/* Score Chart */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4">Score Breakdown</h3>
          <ScoreChart data={chartData} />
        </div>

        {/* Detailed Scores Grid */}
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          {isWriting ? (
            <>
              <DetailedScoreCard
                label="Task Achievement"
                score={writingResult?.task_achievement || writingResult?.task_response || 0}
                maxScore={9}
              />
              <DetailedScoreCard
                label="Coherence & Cohesion"
                score={writingResult?.coherence_cohesion || 0}
                maxScore={9}
              />
              <DetailedScoreCard
                label="Lexical Resource"
                score={writingResult?.lexical_resource || 0}
                maxScore={9}
              />
              <DetailedScoreCard
                label="Grammatical Range"
                score={writingResult?.grammatical_accuracy || 0}
                maxScore={9}
              />
            </>
          ) : (
            <>
              <DetailedScoreCard
                label="Fluency & Coherence"
                score={speakingResult?.fluency_coherence || 0}
                maxScore={9}
              />
              <DetailedScoreCard
                label="Lexical Resource"
                score={speakingResult?.lexical_resource || 0}
                maxScore={9}
              />
              <DetailedScoreCard
                label="Grammatical Range"
                score={speakingResult?.grammatical_accuracy || 0}
                maxScore={9}
              />
              <DetailedScoreCard
                label="Pronunciation"
                score={speakingResult?.pronunciation || 0}
                maxScore={9}
              />
            </>
          )}
        </div>

        {/* Feedback Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h3 className="text-lg font-semibold mb-3">Examiner Feedback</h3>
          <p className="text-gray-700 leading-relaxed">{result.feedback}</p>
        </div>

        {/* Strengths and Improvements */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div className="bg-green-50 rounded-lg p-6 border border-green-100">
            <h3 className="font-semibold text-green-800 mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              Your Strengths
            </h3>
            <ul className="space-y-3">
              {result.strengths.map((strength, i) => (
                <li key={i} className="flex items-start gap-3 text-green-700">
                  <span className="w-6 h-6 bg-green-200 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                    {i + 1}
                  </span>
                  <span>{strength}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-orange-50 rounded-lg p-6 border border-orange-100">
            <h3 className="font-semibold text-orange-800 mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Areas to Improve
            </h3>
            <ul className="space-y-3">
              {result.improvements.map((improvement, i) => (
                <li key={i} className="flex items-start gap-3 text-orange-700">
                  <span className="w-6 h-6 bg-orange-200 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                    {i + 1}
                  </span>
                  <span>{improvement}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Sample Corrections (Writing) or Model Answer (Speaking) */}
        {isWriting && writingResult?.sample_corrections && writingResult.sample_corrections.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h3 className="text-lg font-semibold mb-3">Sample Corrections</h3>
            <div className="space-y-3">
              {writingResult.sample_corrections.map((correction, i) => (
                <div key={i} className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
                  <p className="text-gray-700">{correction}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isWriting && speakingResult?.model_answer && (
          <div className="bg-blue-50 rounded-lg p-6 mb-6 border border-blue-100">
            <h3 className="font-semibold text-blue-800 mb-3">Model Answer (Band 8-9)</h3>
            <p className="text-blue-700 leading-relaxed">{speakingResult.model_answer}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-center gap-4">
          <Link
            href="/dashboard"
            className="px-6 py-3 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 font-medium"
          >
            Back to Dashboard
          </Link>
          <Link
            href={isWriting ? '/writing' : '/speaking'}
            className={`px-6 py-3 rounded-md text-white font-medium ${
              isWriting ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'
            }`}
          >
            Practice Again
          </Link>
        </div>
      </div>
    </div>
  );
}

function DetailedScoreCard({ label, score, maxScore }: { label: string; score: number; maxScore: number }) {
  const percentage = (score / maxScore) * 100;
  
  const getColor = (score: number) => {
    if (score >= 7) return { bg: 'bg-green-500', text: 'text-green-600' };
    if (score >= 5.5) return { bg: 'bg-blue-500', text: 'text-blue-600' };
    if (score >= 4) return { bg: 'bg-orange-500', text: 'text-orange-600' };
    return { bg: 'bg-red-500', text: 'text-red-600' };
  };

  const colors = getColor(score);

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <p className="text-sm text-gray-600 mb-2">{label}</p>
      <p className={`text-3xl font-bold ${colors.text} mb-2`}>{score}</p>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full ${colors.bg} transition-all`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function getBandDescription(score: number): string {
  if (score >= 9) return 'Expert User';
  if (score >= 8) return 'Very Good User';
  if (score >= 7) return 'Good User';
  if (score >= 6) return 'Competent User';
  if (score >= 5) return 'Modest User';
  if (score >= 4) return 'Limited User';
  return 'Extremely Limited User';
}
