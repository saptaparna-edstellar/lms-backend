-- Seed data — all accounts use password: demo1234
-- bcrypt hash of 'demo1234' with cost 10

INSERT INTO users (name, email, password_hash, role, plan, status) VALUES
  ('Admin',          'admin@edusync.com',          '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'admin',   'Gold',   'active'),
  ('Priya Sharma',   'priya.sharma@example.com',   '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Silver', 'active'),
  ('Arjun Mehta',    'arjun.mehta@example.com',    '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Gold',   'active'),
  ('Sneha Patil',    'sneha.patil@example.com',    '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Bronze', 'active'),
  ('Rahul Verma',    'rahul.verma@example.com',    '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Silver', 'active'),
  ('Kavita Nair',    'kavita.nair@example.com',    '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Bronze', 'pending'),
  ('Deepak Joshi',   'deepak.joshi@example.com',   '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Gold',   'active'),
  ('Anita Singh',    'anita.singh@example.com',    '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Silver', 'active'),
  ('Vikram Rao',     'vikram.rao@example.com',     '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Bronze', 'inactive'),
  ('Meera Krishnan', 'meera.krishnan@example.com', '$2a$10$IgEiUraD3NGIz6FJPbfXle3bbj4mFedBf6ovt.VLyXLd8RicNL4.y', 'learner', 'Gold',   'active')
ON CONFLICT (email) DO NOTHING;

INSERT INTO courses (title, description, instructor, duration, category, plan, status) VALUES
  ('PMP Certification Prep',
   'Comprehensive preparation for the Project Management Professional certification covering all 10 knowledge areas and 5 process groups.',
   'Dr. Sarah Mitchell', '40 hours', 'Management', 'Silver', 'published'),

  ('CISSP Security Masterclass',
   'In-depth coverage of all 8 CISSP domains for information security professionals seeking top-level certification.',
   'Prof. James Chen', '60 hours', 'Security', 'Gold', 'published'),

  ('AWS Solutions Architect',
   'Complete guide to designing and deploying scalable, highly available, and fault-tolerant systems on AWS.',
   'Michael Rodriguez', '35 hours', 'Cloud', 'Silver', 'published'),

  ('Agile & Scrum Fundamentals',
   'Master Agile methodologies and Scrum framework for modern software development teams.',
   'Emily Watson', '20 hours', 'Agile', 'Bronze', 'published'),

  ('Data Science with Python',
   'Hands-on data science using Python, pandas, NumPy, scikit-learn, and visualization libraries.',
   'Dr. Priya Patel', '50 hours', 'Technology', 'Silver', 'published'),

  ('Leadership & Management',
   'Develop essential leadership skills for managing teams and driving organizational success.',
   'Robert Thompson', '25 hours', 'Management', 'Bronze', 'published')
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'PMP Study Guide 2024', 'PDF', id, 'Silver', '8.2 MB', true, true FROM courses WHERE title = 'PMP Certification Prep'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'Project Charter Template', 'Template', id, 'Bronze', '1.1 MB', true, false FROM courses WHERE title = 'PMP Certification Prep'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'Risk Register Spreadsheet', 'Template', id, 'Silver', '0.8 MB', true, false FROM courses WHERE title = 'PMP Certification Prep'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'CISSP Domain 1 Study Notes', 'PDF', id, 'Gold', '12.4 MB', true, true FROM courses WHERE title = 'CISSP Security Masterclass'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'CISSP Practice Questions', 'PDF', id, 'Gold', '5.6 MB', true, false FROM courses WHERE title = 'CISSP Security Masterclass'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'AWS Architecture Diagrams', 'PDF', id, 'Silver', '3.2 MB', true, true FROM courses WHERE title = 'AWS Solutions Architect'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'Scrum Sprint Planning Video', 'Video', id, 'Bronze', '245 MB', false, true FROM courses WHERE title = 'Agile & Scrum Fundamentals'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'PMP Exam Prep Slides', 'PDF', id, 'Silver', '4.8 MB', true, true FROM courses WHERE title = 'PMP Certification Prep'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'Scrum Framework Poster', 'Template', id, 'Bronze', '2.1 MB', true, false FROM courses WHERE title = 'Agile & Scrum Fundamentals'
ON CONFLICT DO NOTHING;

INSERT INTO resources (title, type, course_id, plan, size, downloadable, previewable)
SELECT 'DevOps Pipeline Handbook', 'PDF', id, 'Gold', '6.7 MB', true, true FROM courses WHERE title = 'AWS Solutions Architect'
ON CONFLICT DO NOTHING;

-- Enrollments for Priya
INSERT INTO enrollments (learner_id, course_id, progress, status)
SELECT u.id, c.id, 65, 'in_progress'
FROM users u, courses c
WHERE u.email = 'priya.sharma@example.com' AND c.title = 'PMP Certification Prep'
ON CONFLICT DO NOTHING;

INSERT INTO enrollments (learner_id, course_id, progress, status)
SELECT u.id, c.id, 30, 'in_progress'
FROM users u, courses c
WHERE u.email = 'priya.sharma@example.com' AND c.title = 'Agile & Scrum Fundamentals'
ON CONFLICT DO NOTHING;

-- Assignments for Priya (PMP resources)
INSERT INTO assignments (learner_id, resource_id, assigned_by)
SELECT u.id, r.id, admin.id
FROM users u, resources r, users admin
WHERE u.email = 'priya.sharma@example.com'
  AND r.title IN ('PMP Study Guide 2024', 'Project Charter Template', 'Risk Register Spreadsheet', 'PMP Exam Prep Slides')
  AND admin.role = 'admin'
ON CONFLICT DO NOTHING;
