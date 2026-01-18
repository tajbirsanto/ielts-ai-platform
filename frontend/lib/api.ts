// Get API URL at runtime to ensure it works in browser
const getApiUrl = () => {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  }
  return 'http://localhost:8000';
};

export interface SignUpData {
  email: string;
  password: string;
  full_name: string;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: {
    id: string;
    email: string;
    full_name: string;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  created_at?: string;
}

export interface UserStats {
  writing_count: number;
  speaking_count: number;
  writing_avg: number;
  speaking_avg: number;
  total_tests: number;
}

export interface WritingPrompt {
  prompt: string;
  task_type: string;
  word_limit: string;
  time_limit: string;
}

export interface WritingSubmission {
  task_type: string;
  prompt: string;
  response: string;
}

export interface WritingResult {
  submission_id: string;
  task_type: string;
  overall_score: number;
  task_achievement?: number;
  task_response?: number;
  coherence_cohesion: number;
  lexical_resource: number;
  grammatical_accuracy: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  sample_corrections: string[];
}

export interface SpeakingQuestion {
  part: number;
  questions: string[];
  instructions: string;
  time_limit: string;
}

export interface SpeakingSubmission {
  part: number;
  question: string;
  transcript: string;
}

export interface SpeakingResult {
  submission_id: string;
  part: number;
  overall_score: number;
  fluency_coherence: number;
  lexical_resource: number;
  grammatical_accuracy: number;
  pronunciation: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  model_answer: string;
}

class ApiClient {
  private getAuthHeader(): HeadersInit {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const API_URL = getApiUrl();
    const url = `${API_URL}${endpoint}`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...this.getAuthHeader(),
      ...options.headers,
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
        throw new Error(error.detail || 'Request failed');
      }

      return response.json();
    } catch (error) {
      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        console.error('Network error - API URL:', API_URL, 'Endpoint:', endpoint);
        throw new Error('Unable to connect to server. Please check if the backend is running.');
      }
      throw error;
    }
  }

  // Auth
  async signUp(data: SignUpData): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async signIn(data: SignInData): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getProfile(): Promise<UserProfile> {
    return this.request<UserProfile>('/api/auth/me');
  }

  async getStats(): Promise<UserStats> {
    return this.request<UserStats>('/api/auth/stats');
  }

  // Writing
  async getWritingPrompt(taskType: 'task1' | 'task2'): Promise<WritingPrompt> {
    return this.request<WritingPrompt>(`/api/writing/prompts/${taskType}`);
  }

  async submitWriting(data: WritingSubmission): Promise<WritingResult> {
    return this.request<WritingResult>('/api/writing/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getWritingHistory(limit = 10): Promise<{ submissions: WritingResult[] }> {
    return this.request<{ submissions: WritingResult[] }>(`/api/writing/history?limit=${limit}`);
  }

  // Speaking
  async getSpeakingQuestions(part: 1 | 2 | 3): Promise<SpeakingQuestion> {
    return this.request<SpeakingQuestion>(`/api/speaking/questions/${part}`);
  }

  async submitSpeaking(data: SpeakingSubmission): Promise<SpeakingResult> {
    return this.request<SpeakingResult>('/api/speaking/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async transcribeAudio(audioBlob: Blob): Promise<{ transcript: string }> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const API_URL = getApiUrl();
    const response = await fetch(`${API_URL}/api/speaking/transcribe`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Transcription failed' }));
      throw new Error(error.detail);
    }

    return response.json();
  }

  async getSpeakingHistory(limit = 10): Promise<{ submissions: SpeakingResult[] }> {
    return this.request<{ submissions: SpeakingResult[] }>(`/api/speaking/history?limit=${limit}`);
  }
}

export const api = new ApiClient();
