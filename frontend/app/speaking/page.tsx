'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { api, SpeakingQuestion, SpeakingResult } from '@/lib/api';
import ScoreChart from '@/components/ScoreChart';
import { Loader2, Mic, MicOff, Clock, CheckCircle, AlertCircle, RefreshCw, Play, Square } from 'lucide-react';

export default function SpeakingPage() {
  const router = useRouter();
  const { isAuthenticated } = useStore();
  
  const [step, setStep] = useState<'select' | 'practice' | 'result'>('select');
  const [part, setPart] = useState<1 | 2 | 3>(1);
  const [question, setQuestion] = useState<SpeakingQuestion | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [result, setResult] = useState<SpeakingResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // Recording timer
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRecording]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectPart = async (selectedPart: 1 | 2 | 3) => {
    setPart(selectedPart);
    setIsLoading(true);
    setError('');

    try {
      const questionData = await api.getSpeakingQuestions(selectedPart);
      setQuestion(questionData);
      setCurrentQuestionIndex(0);
      setStep('practice');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load questions');
    } finally {
      setIsLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        setAudioBlob(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
    } catch (err) {
      setError('Failed to access microphone. Please allow microphone access.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;

    setIsLoading(true);
    setError('');

    try {
      const result = await api.transcribeAudio(audioBlob);
      setTranscript(result.transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transcription failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!question || !transcript) return;

    setIsLoading(true);
    setError('');

    try {
      const resultData = await api.submitSpeaking({
        part,
        question: question.questions[currentQuestionIndex],
        transcript,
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
    setPart(1);
    setQuestion(null);
    setCurrentQuestionIndex(0);
    setTranscript('');
    setResult(null);
    setError('');
    setAudioBlob(null);
    setRecordingTime(0);
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Speaking Practice</h1>
          <p className="text-gray-600 mt-1">
            Practice IELTS Speaking Parts 1, 2, or 3 with AI feedback
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* Step: Select Part */}
        {step === 'select' && (
          <div className="grid md:grid-cols-3 gap-6">
            <PartCard
              part={1}
              title="Part 1 - Introduction"
              description="Answer questions about familiar topics like home, work, studies, and interests."
              duration="4-5 minutes"
              onClick={() => handleSelectPart(1)}
              isLoading={isLoading && part === 1}
            />
            <PartCard
              part={2}
              title="Part 2 - Long Turn"
              description="Speak for 1-2 minutes on a given topic with 1 minute preparation time."
              duration="3-4 minutes"
              onClick={() => handleSelectPart(2)}
              isLoading={isLoading && part === 2}
            />
            <PartCard
              part={3}
              title="Part 3 - Discussion"
              description="Discuss abstract ideas and issues related to the Part 2 topic."
              duration="4-5 minutes"
              onClick={() => handleSelectPart(3)}
              isLoading={isLoading && part === 3}
            />
          </div>
        )}

        {/* Step: Practice */}
        {step === 'practice' && question && (
          <div className="space-y-6">
            {/* Question */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="font-semibold text-gray-900">
                  Part {part} - Question {currentQuestionIndex + 1} of {question.questions.length}
                </h3>
                <span className="text-sm text-gray-500">
                  <Clock className="w-4 h-4 inline mr-1" />
                  {question.time_limit}
                </span>
              </div>
              <p className="text-lg text-gray-700 whitespace-pre-wrap">
                {question.questions[currentQuestionIndex]}
              </p>
              <p className="text-sm text-gray-500 mt-4">
                {question.instructions}
              </p>
            </div>

            {/* Recording Section */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Record Your Response</h3>
              
              <div className="flex flex-col items-center gap-4">
                {/* Recording Timer */}
                <div className="text-3xl font-mono text-gray-700">
                  {formatTime(recordingTime)}
                </div>

                {/* Recording Button */}
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition ${
                    isRecording
                      ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {isRecording ? (
                    <Square className="w-8 h-8 text-white" />
                  ) : (
                    <Mic className="w-8 h-8 text-white" />
                  )}
                </button>
                <p className="text-sm text-gray-500">
                  {isRecording ? 'Click to stop recording' : 'Click to start recording'}
                </p>

                {/* Audio Playback */}
                {audioBlob && !isRecording && (
                  <div className="w-full">
                    <audio
                      controls
                      src={URL.createObjectURL(audioBlob)}
                      className="w-full mt-4"
                    />
                    <button
                      onClick={handleTranscribe}
                      disabled={isLoading}
                      className="mt-4 w-full py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 flex items-center justify-center gap-2"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Transcribing...
                        </>
                      ) : (
                        'Transcribe Audio'
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Transcript */}
            <div className="bg-white rounded-lg shadow p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Transcript (edit if needed)
              </label>
              <textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                className="w-full h-40 px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Your transcribed response will appear here, or you can type directly..."
              />
              <p className="text-sm text-gray-500 mt-2">
                Word count: {transcript.trim() ? transcript.trim().split(/\s+/).length : 0}
              </p>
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
                disabled={isLoading || transcript.trim().split(/\s+/).length < 20}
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
                  { name: 'Fluency', score: result.fluency_coherence },
                  { name: 'Lexical', score: result.lexical_resource },
                  { name: 'Grammar', score: result.grammatical_accuracy },
                  { name: 'Pronunciation', score: result.pronunciation },
                ]}
              />
            </div>

            {/* Detailed Scores */}
            <div className="grid md:grid-cols-4 gap-4">
              <ScoreCard label="Fluency & Coherence" score={result.fluency_coherence} />
              <ScoreCard label="Lexical Resource" score={result.lexical_resource} />
              <ScoreCard label="Grammar" score={result.grammatical_accuracy} />
              <ScoreCard label="Pronunciation" score={result.pronunciation} />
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

            {/* Model Answer */}
            {result.model_answer && (
              <div className="bg-blue-50 rounded-lg p-6">
                <h3 className="font-semibold text-blue-800 mb-3">Model Answer (Band 8-9)</h3>
                <p className="text-blue-700">{result.model_answer}</p>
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

function PartCard({
  part,
  title,
  description,
  duration,
  onClick,
  isLoading,
}: {
  part: number;
  title: string;
  description: string;
  duration: string;
  onClick: () => void;
  isLoading: boolean;
}) {
  return (
    <div className="bg-white rounded-lg shadow p-6 flex flex-col">
      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold text-xl mb-4">
        {part}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 mb-4 flex-grow">{description}</p>
      <p className="text-sm text-gray-500 mb-4">
        <Clock className="w-4 h-4 inline mr-1" />
        {duration}
      </p>
      <button
        onClick={onClick}
        disabled={isLoading}
        className="w-full py-3 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading...
          </>
        ) : (
          <>
            <Mic className="w-5 h-5" />
            Start Practice
          </>
        )}
      </button>
    </div>
  );
}

function ScoreCard({ label, score }: { label: string; score: number }) {
  return (
    <div className="bg-white rounded-lg shadow p-4 text-center">
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className="text-2xl font-bold text-green-600">{score}</p>
    </div>
  );
}
