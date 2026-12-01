export type StageId =
  | 'landing'
  | 'onboarding'
  | 'discovery'
  | 'style_1'
  | 'style_2'
  | 'style_3'
  | 'comparison'
  | 'assessment'
  | 'feedback'
  | 'report'
  | 'teacher';

export interface StyleExperience {
  style_number: 1 | 2 | 3;
  completed: boolean;
  score: number;
  max_score: number;
  duration_seconds: number;
  attempts_count: number;
  hints_used: number;
  reflection_text: string;
  metadata: Record<string, unknown>;
  completed_at: string | null;
}

export interface AssessmentAnswerRecord {
  question_index: number;
  question_text: string;
  selected_answer: string;
  correct_answer: string;
  is_correct: number;
}

export interface FinalAssessmentResult {
  id: number;
  score: number;
  total_questions: number;
  percentage: number;
  correct_count: number;
  incorrect_count: number;
  duration_seconds: number;
  created_at: string;
  answers?: AssessmentAnswerRecord[];
}

export interface ExperienceFeedbackData {
  ratings: Record<string, Record<string, number>>;
  easiest_style: string;
  most_active_style: string;
  most_autonomous_style: string;
  preferred_style: string;
  why_preferred: string;
  comment: string;
  created_at?: string;
}

export interface LearnerReport {
  learner_name: string;
  learner_code: string;
  generated_at: string;
  progress_percentage: number;
  completed_stages: string[];
  styles: Record<string, StyleExperience>;
  assessment: FinalAssessmentResult | null;
  feedback: ExperienceFeedbackData | null;
}

export interface LearnerState {
  resumed?: boolean;
  token?: string;
  learner: {
    id: number;
    learner_code: string;
    first_name: string;
    last_name: string;
    display_name: string;
    created_at: string;
    last_active_at: string;
  };
  session: {
    id: number;
    current_stage: StageId;
    completed_stages: string[];
    intro_choice: string | null;
    intro_correct: boolean;
    started_at: string;
    updated_at: string;
    completed_at: string | null;
  };
  styles: Record<string, StyleExperience>;
  style_2_attempts: Array<{
    question_key: string;
    submitted_answer: string;
    is_correct: number;
    hint_used: number;
    attempt_number: number;
    created_at: string;
  }>;
  style_3_attempts?: Style3Attempt[];
  assessment: FinalAssessmentResult | null;
  feedback: ExperienceFeedbackData | null;
  report: LearnerReport | null;
}

export interface Style1QuizQuestion {
  id: string;
  question: string;
  options: string[];
}

export interface Style2Question {
  index: number;
  phase: string;
  situation: string;
  question: string;
  type: 'mcq' | 'open_keywords' | 'keyword_select' | 'number_set' | 'prediction' | 'triple_fill' | 'reflection';
  options?: string[];
  choices?: number[];
  placeholder?: string;
  hint: string;
  min_length?: number;
}

export interface Style2StepReframe {
  analogy: string;
  simpler_question: string;
  example: string;
}

export interface Style2StepEvaluation {
  step_id: string;
  is_correct: boolean;
  error_code: string | null;
  feedback: string;
  encouragement?: string;
  takeaway?: string;
  concept?: string;
  hints: string[];
  reframe: Style2StepReframe | null;
  attempt_number: number;
  state: LearnerState;
}

export interface AssessmentQuestion {
  id: number;
  category: string;
  question: string;
  options: string[];
}

export interface CurriculumPayload {
  style_1_quiz: Style1QuizQuestion[];
  style_2_questions: Style2Question[];
  final_assessment: AssessmentQuestion[];
}

export interface Style3Attempt {
  question_key: string;
  submitted_answer: string;
  is_correct: number;
  hint_used: number;
  attempt_number: number;
  created_at: string;
}

export interface Style3TestCaseResult {
  n: number;
  label: string;
  expected: string | number;
  actual: string | number;
  stdout: string;
  passed: boolean;
  error: string | null;
}

export interface Style3TraceRow {
  iteration: number;
  i: number;
  square: number;
  sum: number | null;
}

export interface Style3LabValidationResult {
  mode: 'sum_squares' | 'sum_even' | 'even_2_to_10';
  valid: boolean;
  all_tests_passed?: boolean;
  syntax_ok: boolean;
  runtime_ok?: boolean;
  uses_for_loop: boolean;
  uses_range: boolean;
  stdout_lines?: string[];
  error_type?: string | null;
  error_message?: string | null;
  test_n?: number;
  actual_result?: number | null;
  test_results?: Style3TestCaseResult[];
  passed_count?: number;
  total_tests?: number;
  trace?: Style3TraceRow[];
  diagnostic?: {
    issue: string;
    produced: string;
    hint: string;
  };
  score?: number;
  feedback: string;
  attempts?: Style3Attempt[];
}

export interface AstValidationResult {
  valid: boolean;
  syntax_ok: boolean;
  uses_for_loop: boolean;
  uses_range: boolean;
  predicted_output: number[];
  expected_output: number[];
  score: number;
  range_understanding: string;
  feedback: string;
}

export interface TeacherAuthStatus {
  configured: boolean;
  mode: 'env' | 'database' | 'setup_required';
}

export interface TeacherLearnerRecord {
  learner_id: number;
  first_name: string;
  last_name: string;
  display_name: string;
  current_stage: string;
  completed_stages: string[];
  progress_percentage: number;
  all_stages_completed: boolean;
  is_completed: boolean;
  started_at: string;
  last_active_at: string;
  completed_at: string | null;
  intro_correct: boolean;
  total_attempts: number;
  style_1_score: number | null;
  style_1_duration: number | null;
  style_2_score: number | null;
  style_2_duration: number | null;
  style_3_score: number | null;
  style_3_duration: number | null;
  assessment_percentage: number | null;
  assessment_score: number | null;
  assessment_total: number | null;
  preferred_style: string | null;
  feedback: {
    preferred_style: string;
    easiest_style: string;
    most_active_style: string;
    most_autonomous_style: string;
    why_preferred: string;
    comment: string;
    created_at: string;
  } | null;
}

export interface TeacherDashboardData {
  kpis: {
    total_learners: number;
    completed_journeys: number;
    avg_assessment_score: number | null;
    style_averages: Record<
      string,
      {
        avg_score: number | null;
        avg_duration: number | null;
        completions: number;
      }
    >;
  };
  preferred_styles: Record<string, number>;
  challenging_activities: Array<{
    activity_code: string;
    question_key: string;
    total_attempts: number;
    failed_attempts: number;
    error_rate: number;
  }>;
  learners: TeacherLearnerRecord[];
  feedback_entries: Array<{
    display_name: string;
    first_name?: string;
    last_name?: string;
    preferred_style: string;
    easiest_style: string;
    most_active_style: string;
    most_autonomous_style: string;
    why_preferred: string;
    comment: string;
    created_at: string;
  }>;
}
