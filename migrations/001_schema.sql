-- LMS Database Schema

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'learner',
  plan          VARCHAR(20)  NOT NULL DEFAULT 'Bronze',
  status        VARCHAR(20)  NOT NULL DEFAULT 'active',
  avatar_url    TEXT,
  created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS courses (
  id            SERIAL PRIMARY KEY,
  title         VARCHAR(255) NOT NULL,
  description   TEXT,
  instructor    VARCHAR(255),
  duration      VARCHAR(100),
  category      VARCHAR(100),
  plan          VARCHAR(20)  NOT NULL DEFAULT 'Bronze',
  status        VARCHAR(20)  NOT NULL DEFAULT 'draft',
  thumbnail_url TEXT,
  created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resources (
  id           SERIAL PRIMARY KEY,
  title        VARCHAR(255) NOT NULL,
  type         VARCHAR(50),
  course_id    INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  plan         VARCHAR(20)  NOT NULL DEFAULT 'Bronze',
  size         VARCHAR(50),
  file_url     TEXT,
  downloadable BOOLEAN NOT NULL DEFAULT true,
  previewable  BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enrollments (
  id          SERIAL PRIMARY KEY,
  learner_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id   INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  progress    INTEGER NOT NULL DEFAULT 0,
  status      VARCHAR(20) NOT NULL DEFAULT 'in_progress',
  enrolled_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, course_id)
);

CREATE TABLE IF NOT EXISTS assignments (
  id          SERIAL PRIMARY KEY,
  learner_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  assigned_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_learner  ON enrollments(learner_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course   ON enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_assignments_learner  ON assignments(learner_id);
CREATE INDEX IF NOT EXISTS idx_assignments_resource ON assignments(resource_id);
CREATE INDEX IF NOT EXISTS idx_resources_course     ON resources(course_id);
