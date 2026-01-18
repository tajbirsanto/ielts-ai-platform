'use client';

import Link from 'next/link';
import { useStore } from '@/lib/store';
import { BookOpen, Mic, PenTool, BarChart3, CheckCircle, ArrowRight } from 'lucide-react';

export default function Home() {
  const user = useStore((state) => state.user);

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Master IELTS with{' '}
            <span className="text-blue-600">AI-Powered</span> Practice
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
            Get instant, accurate feedback on your Writing and Speaking tests. 
            Practice anytime, anywhere, and track your progress to achieve your target band score.
          </p>
          <div className="flex justify-center gap-4">
            {user ? (
              <Link
                href="/dashboard"
                className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition flex items-center gap-2"
              >
                Go to Dashboard <ArrowRight className="w-5 h-5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
                >
                  Get Started Free
                </Link>
                <Link
                  href="/login"
                  className="border-2 border-blue-600 text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
          Complete IELTS Preparation Platform
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          <FeatureCard
            icon={<PenTool className="w-8 h-8 text-blue-600" />}
            title="Writing Practice"
            description="Practice Task 1 & Task 2 with instant AI feedback on all four criteria"
          />
          <FeatureCard
            icon={<Mic className="w-8 h-8 text-green-600" />}
            title="Speaking Practice"
            description="Record your responses and get detailed pronunciation and fluency analysis"
          />
          <FeatureCard
            icon={<BookOpen className="w-8 h-8 text-purple-600" />}
            title="Real IELTS Questions"
            description="Practice with authentic IELTS-style questions for all test parts"
          />
          <FeatureCard
            icon={<BarChart3 className="w-8 h-8 text-orange-600" />}
            title="Track Progress"
            description="Monitor your improvement with detailed score analytics and history"
          />
        </div>
      </section>

      {/* How It Works Section */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <StepCard
              number="1"
              title="Choose Your Test"
              description="Select Writing Task 1, Task 2, or Speaking Part 1, 2, or 3"
            />
            <StepCard
              number="2"
              title="Complete the Task"
              description="Write your response or record your speech within the time limit"
            />
            <StepCard
              number="3"
              title="Get AI Feedback"
              description="Receive instant, detailed feedback with band scores and suggestions"
            />
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-6">
              Why Choose IELTS AI Platform?
            </h2>
            <ul className="space-y-4">
              <BenefitItem text="Instant feedback - no waiting for human examiners" />
              <BenefitItem text="Accurate band scores based on official IELTS criteria" />
              <BenefitItem text="Detailed explanations for every score" />
              <BenefitItem text="Specific suggestions for improvement" />
              <BenefitItem text="Practice unlimited times, 24/7" />
              <BenefitItem text="Track your progress over time" />
            </ul>
          </div>
          <div className="bg-blue-600 rounded-2xl p-8 text-white">
            <h3 className="text-2xl font-bold mb-4">Scoring Criteria</h3>
            <div className="space-y-4">
              <ScoreCriteria title="Writing" items={['Task Achievement', 'Coherence & Cohesion', 'Lexical Resource', 'Grammar']} />
              <ScoreCriteria title="Speaking" items={['Fluency & Coherence', 'Lexical Resource', 'Grammar', 'Pronunciation']} />
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-blue-600 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Improve Your IELTS Score?
          </h2>
          <p className="text-blue-100 text-lg mb-8">
            Join thousands of students using AI to prepare for IELTS
          </p>
          {!user && (
            <Link
              href="/register"
              className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition inline-block"
            >
              Start Practicing Now
            </Link>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p>&copy; 2026 IELTS AI Platform. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition">
      <div className="mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

function StepCard({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
        {number}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

function BenefitItem({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-3">
      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0" />
      <span className="text-gray-700">{text}</span>
    </li>
  );
}

function ScoreCriteria({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="font-semibold mb-2">{title}</h4>
      <ul className="grid grid-cols-2 gap-2 text-sm text-blue-100">
        {items.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}
