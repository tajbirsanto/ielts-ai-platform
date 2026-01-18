import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  full_name: string;
  access_token: string;
}

interface ExamState {
  currentQuestion: number;
  timeRemaining: number;
  answers: Record<string, string>;
  isSubmitting: boolean;
}

interface WritingState {
  taskType: 'task1' | 'task2' | null;
  prompt: string | null;
  response: string;
  wordCount: number;
  timeRemaining: number;
  isTimerRunning: boolean;
}

interface SpeakingState {
  part: 1 | 2 | 3;
  questions: string[];
  currentQuestionIndex: number;
  transcript: string;
  isRecording: boolean;
  audioBlob: Blob | null;
}

interface AppStore {
  // User state
  user: User | null;
  isAuthenticated: boolean;
  
  // Exam state
  exam: ExamState;
  
  // Writing state
  writing: WritingState;
  
  // Speaking state
  speaking: SpeakingState;
  
  // UI state
  isLoading: boolean;
  error: string | null;
  
  // User actions
  setUser: (user: User | null) => void;
  logout: () => void;
  
  // Exam actions
  setExamState: (state: Partial<ExamState>) => void;
  resetExam: () => void;
  
  // Writing actions
  setWritingState: (state: Partial<WritingState>) => void;
  resetWriting: () => void;
  updateWritingResponse: (response: string) => void;
  
  // Speaking actions
  setSpeakingState: (state: Partial<SpeakingState>) => void;
  resetSpeaking: () => void;
  
  // UI actions
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

const initialExamState: ExamState = {
  currentQuestion: 0,
  timeRemaining: 0,
  answers: {},
  isSubmitting: false,
};

const initialWritingState: WritingState = {
  taskType: null,
  prompt: null,
  response: '',
  wordCount: 0,
  timeRemaining: 0,
  isTimerRunning: false,
};

const initialSpeakingState: SpeakingState = {
  part: 1,
  questions: [],
  currentQuestionIndex: 0,
  transcript: '',
  isRecording: false,
  audioBlob: null,
};

export const useStore = create<AppStore>()(
  persist(
    (set) => ({
      // Initial state
      user: null,
      isAuthenticated: false,
      exam: initialExamState,
      writing: initialWritingState,
      speaking: initialSpeakingState,
      isLoading: false,
      error: null,

      // User actions
      setUser: (user) => {
        if (user) {
          localStorage.setItem('token', user.access_token);
        }
        set({ user, isAuthenticated: !!user });
      },
      
      logout: () => {
        localStorage.removeItem('token');
        set({ 
          user: null, 
          isAuthenticated: false,
          exam: initialExamState,
          writing: initialWritingState,
          speaking: initialSpeakingState,
        });
      },

      // Exam actions
      setExamState: (state) => 
        set((prev) => ({ exam: { ...prev.exam, ...state } })),
      
      resetExam: () => set({ exam: initialExamState }),

      // Writing actions
      setWritingState: (state) =>
        set((prev) => ({ writing: { ...prev.writing, ...state } })),
      
      resetWriting: () => set({ writing: initialWritingState }),
      
      updateWritingResponse: (response) => {
        const wordCount = response.trim() ? response.trim().split(/\s+/).length : 0;
        set((prev) => ({
          writing: { ...prev.writing, response, wordCount },
        }));
      },

      // Speaking actions
      setSpeakingState: (state) =>
        set((prev) => ({ speaking: { ...prev.speaking, ...state } })),
      
      resetSpeaking: () => set({ speaking: initialSpeakingState }),

      // UI actions
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),
      clearError: () => set({ error: null }),
    }),
    {
      name: 'ielts-ai-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Helper hook for auth state
export const useAuth = () => {
  const { user, isAuthenticated, setUser, logout } = useStore();
  return { user, isAuthenticated, setUser, logout };
};

// Helper hook for writing state
export const useWriting = () => {
  const { writing, setWritingState, resetWriting, updateWritingResponse } = useStore();
  return { ...writing, setWritingState, resetWriting, updateWritingResponse };
};

// Helper hook for speaking state
export const useSpeaking = () => {
  const { speaking, setSpeakingState, resetSpeaking } = useStore();
  return { ...speaking, setSpeakingState, resetSpeaking };
};

// Backward compatibility exports
export const useAuthStore = useStore;
