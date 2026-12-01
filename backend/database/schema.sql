PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS learners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_code TEXT NOT NULL UNIQUE,
    first_name TEXT NOT NULL DEFAULT '',
    last_name TEXT NOT NULL DEFAULT '',
    display_name TEXT NOT NULL CHECK(length(trim(display_name)) >= 1 AND length(display_name) <= 80),
    password_hash TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_active_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS teacher_account (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    username TEXT NOT NULL UNIQUE CHECK(length(trim(username)) >= 2 AND length(username) <= 60),
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS learning_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_id INTEGER NOT NULL,
    current_stage TEXT NOT NULL DEFAULT 'onboarding',
    completed_stages_json TEXT NOT NULL DEFAULT '[]',
    intro_choice TEXT,
    intro_correct INTEGER DEFAULT 0,
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at TEXT,
    FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    style_number INTEGER,
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_id INTEGER NOT NULL,
    session_id INTEGER NOT NULL,
    activity_code TEXT NOT NULL,
    question_key TEXT NOT NULL,
    submitted_answer TEXT NOT NULL,
    is_correct INTEGER NOT NULL CHECK(is_correct IN (0, 1)),
    hint_used INTEGER NOT NULL DEFAULT 0 CHECK(hint_used IN (0, 1)),
    attempt_number INTEGER NOT NULL DEFAULT 1 CHECK(attempt_number >= 1),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE RESTRICT,
    FOREIGN KEY (session_id) REFERENCES learning_sessions(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS style_experiences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_id INTEGER NOT NULL,
    session_id INTEGER NOT NULL,
    style_number INTEGER NOT NULL CHECK(style_number IN (1, 2, 3)),
    completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
    score REAL NOT NULL DEFAULT 0,
    max_score REAL NOT NULL DEFAULT 0,
    duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK(duration_seconds >= 0),
    attempts_count INTEGER NOT NULL DEFAULT 0 CHECK(attempts_count >= 0),
    hints_used INTEGER NOT NULL DEFAULT 0 CHECK(hints_used >= 0),
    reflection_text TEXT,
    metadata_json TEXT NOT NULL DEFAULT '{}',
    completed_at TEXT,
    UNIQUE(session_id, style_number),
    FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE RESTRICT,
    FOREIGN KEY (session_id) REFERENCES learning_sessions(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS final_assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_id INTEGER NOT NULL,
    session_id INTEGER NOT NULL,
    score INTEGER NOT NULL CHECK(score >= 0),
    total_questions INTEGER NOT NULL CHECK(total_questions > 0),
    percentage REAL NOT NULL CHECK(percentage >= 0 AND percentage <= 100),
    correct_count INTEGER NOT NULL CHECK(correct_count >= 0),
    incorrect_count INTEGER NOT NULL CHECK(incorrect_count >= 0),
    duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK(duration_seconds >= 0),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE RESTRICT,
    FOREIGN KEY (session_id) REFERENCES learning_sessions(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS quiz_answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_id INTEGER NOT NULL,
    assessment_id INTEGER NOT NULL,
    question_index INTEGER NOT NULL CHECK(question_index >= 0),
    question_text TEXT NOT NULL,
    selected_answer TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    is_correct INTEGER NOT NULL CHECK(is_correct IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE RESTRICT,
    FOREIGN KEY (assessment_id) REFERENCES final_assessments(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS experience_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_id INTEGER NOT NULL,
    session_id INTEGER NOT NULL UNIQUE,
    ratings_json TEXT NOT NULL,
    easiest_style TEXT NOT NULL,
    most_active_style TEXT NOT NULL,
    most_autonomous_style TEXT NOT NULL,
    preferred_style TEXT NOT NULL,
    why_preferred TEXT NOT NULL,
    comment TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE RESTRICT,
    FOREIGN KEY (session_id) REFERENCES learning_sessions(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS learning_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_id INTEGER NOT NULL,
    session_id INTEGER NOT NULL UNIQUE,
    report_json TEXT NOT NULL,
    generated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE RESTRICT,
    FOREIGN KEY (session_id) REFERENCES learning_sessions(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_sessions_learner ON learning_sessions(learner_id);
CREATE INDEX IF NOT EXISTS idx_attempts_session_activity ON attempts(session_id, activity_code, question_key);
CREATE INDEX IF NOT EXISTS idx_style_exp_session ON style_experiences(session_id, style_number);
CREATE INDEX IF NOT EXISTS idx_assessments_learner ON final_assessments(learner_id, created_at);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_assessment ON quiz_answers(assessment_id);
