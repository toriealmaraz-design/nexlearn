-- ── NexLearn Database Seed (for Neon SQL Editor) ──
-- Connection string from .env.local:
--   postgresql://neondb_owner:npg_KWRI8qwMXdt7@ep-round-haze-bca3xagi-pooler.c-16.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require

-- 1. Seed admin user (email: admin@nexlearn.local)
-- Password hash is argon2id for "admin123". To generate your own:
--   node -e "const argon2 = require('@fastest/argon2'); argon2.hash('admin123').then(h => console.log(h))"
INSERT INTO users (email, name, is_admin, email_verified, password_hash)
VALUES (
  'admin@nexlearn.local',
  'Admin',
  true,
  now(),
  '\$\\\$argon2id\\$v=19\\$m=65536,t=3,p=4\\$i=uhGwB5eoxV4b8kJ+8848cA\$Kq+dy+W3Yn3m9qJz/ry+8eITdwU3f2J/8qN8RebY7E4'
);

-- 2. Seed 4 core tracks (internal type, ordered)
INSERT INTO tracks (title, description, track_type, order_index)
SELECT * FROM (
  VALUES
  ('Vibe Coding', 'Learn to build full-stack apps with AI-assisted coding', 'internal', 0),
  ('Digital Marketing', 'Master digital marketing fundamentals with curated pathways', 'internal', 1),
  ('Security Fundamentals', 'Essential security for your learning projects and deployments', 'internal', 2),
  ('Productivity', 'Focused techniques for building and maintaining your workflow', 'internal', 3)
) AS t(title, description, track_type, order_index)
ON CONFLICT (title) DO NOTHING;

-- 3. Seed first published lesson in each track
INSERT INTO lessons (track_id, title, description, is_published, orderIndex, phase)
SELECT
  t.id,
  'Welcome to Vibe Coding',
  'In this track you will learn to build full-stack apps using AI tools, direct prompts, and secure deployment practices.',
  true,
  0,
  'foundations'
FROM tracks t
WHERE t.title = 'Vibe Coding';

INSERT INTO lessons (track_id, title, description, is_published, orderIndex, phase)
SELECT
  t.id,
  'Campaign Foundations',
  'Learn the fundamentals of digital marketing: channels, funnels, analytics, and measuring ROI without a paywall.',
  true,
  0,
  'foundations'
FROM tracks t
WHERE t.title = 'Digital Marketing';

INSERT INTO lessons (track_id, title, description, is_published, orderIndex, phase)
SELECT
  t.id,
  'Thinking Securely by Default',
  'Why security matters for every developer, from API key management to authentication and authorization basics.',
  true,
  0,
  'foundations'
FROM tracks t
WHERE t.title = 'Security Fundamentals';

INSERT INTO lessons (track_id, title, description, is_published, orderIndex, phase)
SELECT
  t.id,
  'Your Daily Focus System',
  'Practical methods for building a sustainable learning habit, tracking progress, and choosing the next best step.',
  true,
  0,
  'foundations'
FROM tracks t
WHERE t.title = 'Productivity';

-- 4. Verify: show created records
SELECT '--- users ---' AS section, json_agg(row_to_json(u)) AS data FROM users u
UNION ALL
SELECT '--- tracks ---' AS section, json_agg(row_to_json(t)) AS data FROM tracks t ORDER BY t.order_index
UNION ALL
SELECT '--- lessons ---' AS section, json_agg(row_to_json(l)) AS data FROM lessons l ORDER BY l.track_id, l.orderIndex;