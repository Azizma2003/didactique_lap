import type {
  CurriculumPayload,
  ExperienceFeedbackData,
  LearnerReport,
  LearnerState,
  StageId,
  Style2StepEvaluation,
  Style3LabValidationResult,
  TeacherAuthStatus,
  TeacherDashboardData,
} from '../types';

// Jetons conservés exclusivement en mémoire JavaScript (jamais en stockage persistant navigateur).
let inMemoryLearnerToken: string | null = null;
let inMemoryTeacherToken: string | null = null;

function buildAuthHeaders(scope: 'learner' | 'teacher' | 'none'): Record<string, string> {
  if (scope === 'teacher' && inMemoryTeacherToken) {
    return { Authorization: `Bearer ${inMemoryTeacherToken}` };
  }
  if (scope === 'learner') {
    const token = inMemoryLearnerToken || inMemoryTeacherToken;
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
  }
  return {};
}

async function requestJson<T>(
  url: string,
  options?: RequestInit,
  authScope: 'learner' | 'teacher' | 'none' = 'learner'
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...buildAuthHeaders(authScope),
      ...(options?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erreur serveur (${res.status})`);
  }
  return data as T;
}

export const api = {
  setLearnerToken(token: string | null): void {
    inMemoryLearnerToken = token;
  },

  setTeacherToken(token: string | null): void {
    inMemoryTeacherToken = token;
  },

  hasTeacherToken(): boolean {
    return Boolean(inMemoryTeacherToken);
  },

  getCurriculum(): Promise<CurriculumPayload> {
    return requestJson<CurriculumPayload>('/api/curriculum', undefined, 'none');
  },

  async authenticateStudent(payload: {
    mode: 'register' | 'login';
    first_name: string;
    last_name: string;
    password: string;
  }): Promise<LearnerState> {
    const res = await requestJson<LearnerState & { token?: string }>(
      '/api/learners',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'none'
    );
    if (res.token) {
      inMemoryLearnerToken = res.token;
    }
    return res;
  },

  getLearnerState(learnerId: number): Promise<LearnerState> {
    return requestJson<LearnerState>(`/api/learners/${learnerId}/state`, undefined, 'learner');
  },

  updateSessionProgress(
    sessionId: number,
    currentStage: StageId,
    completedStage?: StageId
  ): Promise<LearnerState> {
    return requestJson<LearnerState>(
      `/api/sessions/${sessionId}/progress`,
      {
        method: 'POST',
        body: JSON.stringify({
          current_stage: currentStage,
          completed_stage: completedStage,
        }),
      },
      'learner'
    );
  },

  submitIntroChoice(
    learnerId: number,
    sessionId: number,
    choice: string
  ): Promise<{ correct: boolean; feedback: string; state: LearnerState }> {
    return requestJson(
      '/api/activities/intro',
      {
        method: 'POST',
        body: JSON.stringify({ learner_id: learnerId, session_id: sessionId, choice }),
      },
      'learner'
    );
  },

  saveStyle1Progress(payload: {
    learner_id: number;
    session_id: number;
    current_step: number;
    highest_step: number;
    completed_steps: number[];
    tokens_explored: string[];
    mini_checks: Record<string, boolean>;
    duration_seconds?: number;
  }): Promise<{ saved: boolean; state: LearnerState }> {
    return requestJson(
      '/api/styles/1/progress',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  completeStyle1(payload: {
    learner_id: number;
    session_id: number;
    answers?: Record<string, number>;
    challenge_results?: Record<string, boolean>;
    duration_seconds: number;
    tokens_explored: string[];
  }): Promise<{
    score: number;
    correct_count: number;
    total: number;
    details: Array<{ id: string; is_correct: boolean; correct_index: number; explanation: string }>;
    state: LearnerState;
  }> {
    return requestJson(
      '/api/styles/1/complete',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  saveStyle2Progress(payload: {
    learner_id: number;
    session_id: number;
    current_step_id: string;
    completed_step_ids: string[];
    hints_by_step: Record<string, number>;
    reframed_steps: string[];
    saved_answers: Record<string, unknown>;
    duration_seconds: number;
  }): Promise<{ saved: boolean; state: LearnerState }> {
    return requestJson(
      '/api/styles/2/progress',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  submitStyle2StepAttempt(payload: {
    learner_id: number;
    session_id: number;
    step_id: string;
    answer: unknown;
    hint_used: boolean;
    hints_level: number;
  }): Promise<Style2StepEvaluation> {
    return requestJson<Style2StepEvaluation>(
      '/api/styles/2/step-attempt',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  submitStyle2Attempt(payload: {
    learner_id: number;
    session_id: number;
    question_index: number;
    answer: unknown;
    hint_used: boolean;
  }): Promise<{ question_index: number; is_correct: boolean; feedback: string; hint: string }> {
    return requestJson(
      '/api/styles/2/attempt',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  completeStyle2(payload: {
    learner_id: number;
    session_id: number;
    duration_seconds: number;
    reflection_text: string;
    hints_used: number;
    mode?: 'socratic_journey';
    hints_by_step?: Record<string, number>;
    reframed_steps?: string[];
  }): Promise<{
    score: number;
    solved_count: number;
    total_questions: number;
    total_attempts: number;
    hints_used: number;
    duration_seconds: number;
    metadata?: Record<string, unknown>;
    state: LearnerState;
  }> {
    return requestJson(
      '/api/styles/2/complete',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  saveStyle3Progress(payload: {
    learner_id: number;
    session_id: number;
    plan_text?: string;
    hypothesis_text?: string;
    code?: string;
    secondary_code?: string;
    hints_levels?: number[];
    hints_used?: number;
    duration_seconds?: number;
    reflections?: Record<string, string>;
    active_tab?: string;
  }): Promise<{ saved: boolean; state: LearnerState }> {
    return requestJson(
      '/api/styles/3/progress',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  validateStyle3Code(payload: {
    learner_id: number;
    session_id: number;
    code: string;
    hint_used: boolean;
    mode?: 'sum_squares' | 'sum_even' | 'even_2_to_10';
    test_n?: number;
    run_suite?: boolean;
  }): Promise<Style3LabValidationResult> {
    return requestJson<Style3LabValidationResult>(
      '/api/styles/3/validate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  completeStyle3(payload: {
    learner_id: number;
    session_id: number;
    mission?: 'sum_squares' | 'even_2_to_10';
    code: string;
    secondary_code?: string;
    duration_seconds: number;
    hints_used: number;
    hints_levels?: number[];
    solution_viewed?: boolean;
    plan_text?: string;
    hypothesis_text?: string;
    reflections?: Record<string, string>;
    difficulties?: string;
    strategy?: string;
    needed_hints?: string;
  }): Promise<{
    score: number;
    validation: Style3LabValidationResult;
    secondary_validation?: Style3LabValidationResult | null;
    state: LearnerState;
  }> {
    return requestJson(
      '/api/styles/3/complete',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  submitAssessment(payload: {
    learner_id: number;
    session_id: number;
    answers: Record<string, number>;
    duration_seconds: number;
  }): Promise<{
    assessment_id: number;
    score: number;
    total_questions: number;
    percentage: number;
    correct_count: number;
    incorrect_count: number;
    duration_seconds: number;
    corrections: Array<{
      id: number;
      category: string;
      question: string;
      selected_index: number | null;
      correct_index: number;
      selected_answer: string;
      correct_answer: string;
      is_correct: boolean;
      explanation: string;
    }>;
    state: LearnerState;
  }> {
    return requestJson(
      '/api/assessment/submit',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  submitFeedback(
    payload: ExperienceFeedbackData & { learner_id: number; session_id: number }
  ): Promise<{ saved: boolean; report: LearnerReport; state: LearnerState }> {
    return requestJson(
      '/api/feedback',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'learner'
    );
  },

  generateReport(learnerId: number): Promise<{ report: LearnerReport; state: LearnerState }> {
    return requestJson(`/api/report/${learnerId}/generate`, { method: 'POST' }, 'learner');
  },

  getTeacherAuthStatus(): Promise<TeacherAuthStatus> {
    return requestJson<TeacherAuthStatus>('/api/teacher/auth-status', undefined, 'none');
  },

  async setupTeacherAccount(
    username: string,
    password: string
  ): Promise<{ token: string; username: string }> {
    const res = await requestJson<{ token: string; username: string }>(
      '/api/teacher/setup',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      'none'
    );
    inMemoryTeacherToken = res.token;
    return res;
  },

  async loginTeacher(
    username: string,
    password: string
  ): Promise<{ token: string; username: string }> {
    const res = await requestJson<{ token: string; username: string }>(
      '/api/teacher/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      'none'
    );
    inMemoryTeacherToken = res.token;
    return res;
  },

  getTeacherDashboard(params?: {
    search?: string;
    status?: string;
    preferred?: string;
  }): Promise<TeacherDashboardData> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.preferred) qs.set('preferred', params.preferred);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<TeacherDashboardData>(
      `/api/teacher/dashboard${suffix}`,
      undefined,
      'teacher'
    );
  },

  async downloadTeacherCsv(): Promise<Blob> {
    const res = await fetch('/api/teacher/export.csv', {
      headers: buildAuthHeaders('teacher'),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Export impossible (${res.status})`);
    }
    return res.blob();
  },
};
