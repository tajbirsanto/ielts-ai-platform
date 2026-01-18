'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { api, UserStats } from '@/lib/api';
import ScoreChart from '@/components/ScoreChart';
import { PenTool, Mic, TrendingUp, FileText, Clock, Target } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useStore();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  useEffect(() => {
    // Check for token immediately on mount
    const token = localStorage.getItem('token');
    setHasToken(!!token);
    setMounted(true);
    
    if (!token) {
      router.replace('/login');
    }
  }, [router]);

  useEffect(() => {
    // Don't fetch until we've checked for token and confirmed we have one
    if (!mounted || hasToken === null || hasToken === false) return;

    const fetchStats = async () => {
      try {
        const data = await api.getStats();
        setStats(data);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch stats:', err);
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        
        // If auth error, logout and redirect
        if (errorMessage.includes('token') || errorMessage.includes('Invalid') || 
            errorMessage.includes('expired') || errorMessage.includes('authenticated')) {
          logout();
          router.replace('/login');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [mounted, hasToken, router, logout]);

  // Show loading while hydrating or checking token
  if (!mounted || hasToken === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Redirect if no token (this shouldn't show, just a safety)
  if (hasToken === false) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Redirecting to login...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // Show error if there was a problem fetching stats
  if (error && !isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md text-center max-w-md">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Connection Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const chartData = stats ? [
    { name: 'Writing', score: stats.writing_avg || 0 },
    { name: 'Speaking', score: stats.speaking_avg || 0 },
  ] : [];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.full_name}!
          </h1>
          <p className="text-gray-600 mt-1">
            Track your progress and continue practicing
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <QuickActionCard
            href="/writing"
            icon={<PenTool className="w-8 h-8 text-blue-600" />}
            title="Writing Practice"
            description="Practice Task 1 or Task 2 with AI feedback"
            buttonText="Start Writing"
            color="blue"
          />
          <QuickActionCard
            href="/speaking"
            icon={<Mic className="w-8 h-8 text-green-600" />}
            title="Speaking Practice"
            description="Record your responses and get instant feedback"
            buttonText="Start Speaking"
            color="green"
          />
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={<FileText className="w-6 h-6 text-blue-600" />}
            label="Writing Tests"
            value={stats?.writing_count || 0}
            isLoading={isLoading}
          />
          <StatCard
            icon={<Mic className="w-6 h-6 text-green-600" />}
            label="Speaking Tests"
            value={stats?.speaking_count || 0}
            isLoading={isLoading}
          />
          <StatCard
            icon={<TrendingUp className="w-6 h-6 text-purple-600" />}
            label="Avg Writing Score"
            value={stats?.writing_avg ? stats.writing_avg.toFixed(1) : '—'}
            isLoading={isLoading}
          />
          <StatCard
            icon={<Target className="w-6 h-6 text-orange-600" />}
            label="Avg Speaking Score"
            value={stats?.speaking_avg ? stats.speaking_avg.toFixed(1) : '—'}
            isLoading={isLoading}
          />
        </div>

        {/* Charts Section */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Score Overview</h3>
            {stats && (stats.writing_count > 0 || stats.speaking_count > 0) ? (
              <ScoreChart data={chartData} />
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                <div className="text-center">
                  <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Complete some tests to see your scores</p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">IELTS Band Score Guide</h3>
            <div className="space-y-3">
              <BandGuide band="9" description="Expert user" color="green" />
              <BandGuide band="8" description="Very good user" color="green" />
              <BandGuide band="7" description="Good user" color="blue" />
              <BandGuide band="6" description="Competent user" color="blue" />
              <BandGuide band="5" description="Modest user" color="yellow" />
              <BandGuide band="4" description="Limited user" color="orange" />
              <BandGuide band="3" description="Extremely limited" color="red" />
            </div>
          </div>
        </div>

        {/* Tips Section */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-6 text-white">
          <h3 className="text-xl font-semibold mb-4">💡 Tips for Success</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <TipCard
              title="Practice Daily"
              description="Consistent practice is key. Aim for at least one writing or speaking task per day."
            />
            <TipCard
              title="Review Feedback"
              description="Carefully read AI feedback and focus on improving your weak areas."
            />
            <TipCard
              title="Time Yourself"
              description="Practice under timed conditions to build exam readiness."
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickActionCard({
  href,
  icon,
  title,
  description,
  buttonText,
  color,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  buttonText: string;
  color: 'blue' | 'green';
}) {
  const buttonColors = {
    blue: 'bg-blue-600 hover:bg-blue-700',
    green: 'bg-green-600 hover:bg-green-700',
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 flex flex-col">
      <div className="flex items-start gap-4 mb-4">
        <div className="p-3 bg-gray-50 rounded-lg">{icon}</div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="text-gray-600 text-sm">{description}</p>
        </div>
      </div>
      <Link
        href={href}
        className={`mt-auto text-center py-2 px-4 rounded-md text-white font-medium ${buttonColors[color]}`}
      >
        {buttonText}
      </Link>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  isLoading,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  isLoading: boolean;
}) {
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-gray-50 rounded-lg">{icon}</div>
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className="text-2xl font-bold text-gray-900">
            {isLoading ? '...' : value}
          </p>
        </div>
      </div>
    </div>
  );
}

function BandGuide({
  band,
  description,
  color,
}: {
  band: string;
  description: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    green: 'bg-green-100 text-green-800',
    blue: 'bg-blue-100 text-blue-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    orange: 'bg-orange-100 text-orange-800',
    red: 'bg-red-100 text-red-800',
  };

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${colors[color]}`}>
          {band}
        </span>
        <span className="text-gray-700">{description}</span>
      </div>
    </div>
  );
}

function TipCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white/10 rounded-lg p-4">
      <h4 className="font-semibold mb-1">{title}</h4>
      <p className="text-sm text-blue-100">{description}</p>
    </div>
  );
}
