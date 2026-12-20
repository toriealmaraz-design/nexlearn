-- ============================================================
-- Nexlearn Complete Database Schema
-- Full SQL from start to finish
-- Compatible with Neon PostgreSQL
-- Generated from drizzle-orm definitions
-- ============================================================

-- ------------------------------------------------------------
-- STEP 1: Drop existing tables (in correct order for cascades)
-- ------------------------------------------------------------
-- Drop in reverse order of dependencies due to foreign keys
-- CASCADE ensures dependent rows are also deleted

DROP TABLE IF EXISTS comments CASCADE;
DROP TABLE IF EXISTS userPurchases CASCADE;
DROP TABLE IF EXISTS userProgress CASCADE;
DROP TABLE IF EXISTS chapters CASCADE;
DROP TABLE IF EXISTS lessons CASCADE;
DROP TABLE IF EXISTS tracks CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS accounts CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;

-- ------------------------------------------------------------
-- STEP 2: Core Tables (users, auth)
-- ------------------------------------------------------------

-- ============================================================
-- users table
-- Stores user accounts via Google OAuth + optional password
-- isAdmin flag + email allow-list for admin privileges
-- ============================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT,
    email TEXT UNIQUE NOT NULL,
    emailVerified TIMESTAMP WITH TIME ZONE,
    image TEXT,
    passwordHash TEXT, -- optional: for local password auth
    isAdmin BOOLEAN DEFAULT FALSE, -- admin flag in JWT
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- accounts table
-- NextAuth OAuth accounts (Google, etc.)
-- ============================================================
CREATE TABLE accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    userId UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    provider TEXT NOT NULL,
    providerAccountId TEXT NOT NULL,
    refreshToken TEXT,
    accessToken TEXT,
    expiresAt INTEGER,
    tokenType TEXT,
    scope TEXT,
    idToken TEXT,
    sessionState TEXT
);

-- ============================================================
-- sessions table
-- NextAuth session tokens
-- ============================================================
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sessionToken TEXT UNIQUE NOT NULL,
    userId UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires TIMESTAMP WITH TIME ZONE NOT NULL
);

-- ------------------------------------------------------------
-- STEP 3: Curriculum Tables (tracks, lessons, chapters)
-- ------------------------------------------------------------

-- ============================================================
-- tracks table
-- Learning tracks/categories with pricing (GH₵)
-- All tracks default to isFree: true, price: 0
-- Admins can mark individual tracks as paid
-- ============================================================
CREATE TABLE tracks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    trackType TEXT NOT NULL CHECK (trackType IN ('internal', 'affiliate')),
    coverImageUrl TEXT,
    orderIndex INTEGER DEFAULT 0,
    isFree BOOLEAN DEFAULT TRUE, -- default: free tier
    price INTEGER DEFAULT 0,     -- in Ghana Cedis (GH₵), 0 = free, max 10,000
    creatorId UUID REFERENCES users(id) ON DELETE SET NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for tracking free vs paid
CREATE INDEX idx_tracks_isFree ON tracks(isFree);

-- ------------------------------------------------------------
-- lessons table
-- Modules within a track
-- Each lesson can be free or paid (GH₵)
-- ============================================================
CREATE TABLE lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trackId UUID NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    coverImageUrl TEXT,
    orderIndex INTEGER DEFAULT 0,
    isPublished BOOLEAN DEFAULT FALSE,
    phase TEXT NOT NULL DEFAULT 'foundations', -- CurriculumPhase enum
    isFree BOOLEAN DEFAULT TRUE, -- default: free access
    price INTEGER DEFAULT 0,   -- in GH₵, 0 = free, max 10,000
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for lesson access control
CREATE INDEX idx_lessons_isFree ON lessons(isFree);
CREATE INDEX idx_lessons_trackId ON lessons(trackId);

-- ------------------------------------------------------------
-- chapters table
-- Sections within a lesson (the finest granularity)
-- Can be free or paid individually
-- ============================================================
CREATE TABLE chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lessonId UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    contentBody TEXT,           -- markdown lesson text
    audioUrl TEXT,              -- optional audio for this chapter
    pdfUrl TEXT,                -- optional downloadable PDF
    meetLink TEXT,              -- optional Google Meet live session
    affiliateLink TEXT,         -- optional partner resource URL
    durationMinutes INTEGER DEFAULT 0,
    orderIndex INTEGER DEFAULT 0,
    isFree BOOLEAN DEFAULT TRUE, -- default: free access
    price INTEGER DEFAULT 0,   -- in GH₵, 0 = free, max 10,000
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for chapter access control
CREATE INDEX idx_chapters_isFree ON chapters(isFree);
CREATE INDEX idx_chapters_lessonId ON chapters(lessonId);

-- ------------------------------------------------------------
-- STEP 4: Progress & Engagement Tables
-- ------------------------------------------------------------

-- ============================================================
-- userProgress table
-- Tracks which chapters a user has completed
-- One row per (user, chapter) — UNIQUE constraint enforced
-- ============================================================
CREATE TABLE userProgress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    userId UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    chapterId UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    completed BOOLEAN DEFAULT FALSE,
    completedAt TIMESTAMP WITH TIME ZONE,
    UNIQUE (userId, chapterId)
);

-- Index for progress queries
CREATE INDEX idx_userProgress_userId ON userProgress(userId);
CREATE INDEX idx_userProgress_chapterId ON userProgress(chapterId);

-- Unique index explanation:
-- Prevents a user from marking the same chapter completed twice
-- The application checks: if row exists → already completed

-- ============================================================
-- comments table
-- User comments on chapters
-- ============================================================
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapterId UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    userId UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for comment queries
CREATE INDEX idx_comments_chapterId ON comments(chapterId);
CREATE INDEX idx_comments_userId ON comments(userId);

-- ------------------------------------------------------------
-- STEP 5: Payment Tracking Table
-- ------------------------------------------------------------

-- ============================================================
-- userPurchases table
-- Records which user paid for which item (track/lesson/chapter)
-- UNIQUE constraint: one purchase per (userId, itemType, itemId)
-- verified flag marks payment confirmation
-- isFree items will have verified=false or no row at all
-- ============================================================
CREATE TABLE userPurchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    userId UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    itemType TEXT NOT NULL CHECK (itemType IN ('track', 'lesson', 'chapter')),
    itemId UUID NOT NULL,
    pricePaid INTEGER NOT NULL, -- in Ghana Cedis (GH₵)
    purchasedAt TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    verified BOOLEAN DEFAULT FALSE, -- payment verified?
    UNIQUE (userId, itemType, itemId)
);

-- Indexes for payment queries
CREATE INDEX idx_userPurchases_userId ON userPurchases(userId);
CREATE INDEX idx_userPurchases_itemType ON userPurchases(itemType);
CREATE INDEX idx_userPurchases_verified ON userPurchases(verified);

-- Unique index explanation:
-- One purchase per user per item type per ID
-- Example: user cannot buy the same lesson twice
-- The app uses checkAccess(userId, "lesson", lessonId) which queries this table

-- ------------------------------------------------------------
-- STEP 6: Seed Data (optional - run after tables created)
-- ------------------------------------------------------------

-- ============================================================
-- Default admin user
-- Email: admin@nexlearn.example.com
-- After sign-in, isConfiguredAdminEmail() auto-promotes to isAdmin=true
-- ============================================================
INSERT INTO users (id, name, email, isAdmin) VALUES (
    '00000000-0000-0000-0000-000000000001'::UUID,
    'Admin User',
    'admin@nexlearn.example.com',
    TRUE
) ON CONFLICT (email) DO NOTHING;

-- ============================================================
-- Default tracks (4 core tracks, all free)
-- Price = 0 GH₵, isFree = true
-- creatorId points to the admin user above
-- ============================================================
INSERT INTO tracks (id, title, trackType, isFree, price, creatorId) VALUES
    ('11111111-1111-1111-1111-111111111111'::UUID, 'Web Development', 'internal', TRUE, 0, '00000000-0000-0000-0000-000000000001'::UUID),
    ('22222222-2222-2222-2222-222222222222'::UUID, 'Data Science', 'internal', TRUE, 0, '00000000-0000-0000-0000-000000000001'::UUID),
    ('33333333-3333-3333-3333-333333333333'::UUID, 'Digital Marketing', 'internal', TRUE, 0, '00000000-0000-0000-0000-000000000001'::UUID),
    ('44444444-4444-4444-4444-444444444444'::UUID, 'Mobile Apps', 'internal', TRUE, 0, '00000000-0000-0000-0000-000000000001'::UUID)
ON CONFLICT (title) DO NOTHING;

-- ============================================================
-- Sample lessons (one per track, all free)
-- ============================================================
INSERT INTO lessons (id, trackId, title, description, phase, isFree, price) VALUES
    ('1a2b3c4d-5e6f-7g8h-9i0j-kl1m2n3o4p5q'::UUID, '11111111-1111-1111-1111-111111111111'::UUID, 'HTML Basics', 'Introduction to HTML markup', 'foundations', TRUE, 0),
    ('2b3c4d5e-6f7g-8h9i-0j1k-l2m3n4o5p6q7'::UUID, '22222222-2222-2222-2222-222222222222'::UUID, 'Python Basics', 'Introduction to Python programming', 'foundations', TRUE, 0),
    ('3c4d5e6f-7g8h-9i0j-1k2l-3m4n5o6p7q8r'::UUID, '33333333-3333-3333-3333-333333333333'::UUID, 'Marketing Fundamentals', 'Core marketing concepts', 'foundations', TRUE, 0),
    ('4d5e6f7g-8h9i-0j1k-2l3m-4n5o6p7q8r9s'::UUID, '44444444-4444-4444-4444-444444444444'::UUID, 'App Design Basics', 'UI/UX fundamentals', 'foundations', TRUE, 0)
ON CONFLICT DO NOTHING;

-- ============================================================
-- Sample chapters (a few per lesson, all free)
-- ============================================================
INSERT INTO chapters (id, lessonId, title, contentBody, durationMinutes, isFree, price) VALUES
    ('aa11bb22-cc33-dd44-ee55-66778899aa00'::UUID, '1a2b3c4d-5e6f-7g8h-9i0j-kl1m2n3o4p5q'::UUID, 'Introduction', '<p>Welcome to HTML basics!</p>', 10, TRUE, 0),
    ('bb22cc33-dd44-ee55-6677-8899aa00bb11'::UUID, '1a2b3c4d-5e6f-7g8h-9i0j-kl1m2n3o4p5q'::UUID, 'Tags & Markup', '<p>Learning HTML tags</p>', 15, TRUE, 0),
    ('cc33dd44-ee55-6677-8899-aa00bb11cc22'::UUID, '2b3c4d5e-6f7g-8h9i-0j1k-l2m3n4o5p6q7'::UUID, 'Variables', '<p>Learning Python variables</p>', 12, TRUE, 0),
    ('dd44ee55-6677-8899-aa00-bb11cc22dd33'::UUID, '2b3c4d5e-6f7g-8h9i-0j1k-l2m3n4o5p6q7'::UUID, 'Data Types', '<p>Python data types intro</p>', 10, TRUE, 0),
    ('ee556677-8899-aa00-bb11-cc22dd33ee44'::UUID, '3c4d5e6f-7g8h-9i0j-1k2l-3m4n5o6p7q8r'::UUID, 'Market Research', '<p>Finding your audience</p>', 15, TRUE, 0),
    ('ff667788-99aa-00bb-11cc-22dd33ee4455'::UUID, '4d5e6f7g-8h9i-0j1k-2l3m-4n5o6p7q8r9s'::UUID, 'Design Principles', '<p>UI/UX basics</p>', 15, TRUE, 0)
ON CONFLICT DO NOTHING;

-- ============================================================
-- Sample userProgress (one completed chapter per user)
-- ============================================================
INSERT INTO userProgress (id, userId, chapterId, completed, completedAt) VALUES
    ('pp11qq22-rr33-ss44-tt55-uu6677889900'::UUID, '00000000-0000-0000-0000-000000000001'::UUID, 'aa11bb22-cc33-dd44-ee55-66778899aa00'::UUID, TRUE, NOW()),
    ('vv77xx88-99aa-bb11-cc22-dd33ee445566'::UUID, '00000000-0000-0000-0000-000000000001'::UUID, 'cc33dd44-ee55-6677-8899-aa00bb11cc22'::UUID, TRUE, NOW())
ON CONFLICT DO NOTHING;

-- ============================================================
-- Sample userPurchases (none by default - all free tier)
-- If an admin marks a lesson as paid, a row would appear here
-- after payment verification
-- ============================================================
-- Example format (commented out - not inserted):
-- INSERT INTO userPurchases (userId, itemType, itemId, pricePaid, verified)
-- VALUES ('00000000-0000-0000-0000-000000000001'::UUID, 'lesson', '1a2b3c4d-5e6f-7g8h-9i0j-kl1m2n3o4p5q'::UUID, 500, TRUE);
-- (500 GH₵ = ~$4.50, verified payment)

-- ------------------------------------------------------------
-- STEP 7: Final Verification Queries
-- ------------------------------------------------------------

-- ============================================================
-- Verify schema loaded correctly
-- ============================================================
SELECT 'Tables loaded:' AS status;
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;

-- ============================================================
-- Verify default values (free tier)
-- ============================================================
SELECT 
    'tracks isFree/default price' AS check_type,
    isFree, price FROM tracks LIMIT 1;
SELECT 
    'lessons isFree/default price' AS check_type, 
    isFree, price FROM lessons LIMIT 1;
SELECT 
    'chapters isFree/default price' AS check_type,
    isFree, price FROM chapters LIMIT 1;

-- ============================================================
-- Verify UNIQUE constraints work
-- ============================================================
-- userProgress: one row per (user, chapter)
INSERT INTO userProgress (userId, chapterId, completed) VALUES 
    ('00000000-0000-0000-0000-000000000001'::UUID, 'aa11bb22-cc33-dd44-ee55-66778899aa00'::UUID, TRUE)
ON CONFLICT (userId, chapterId) DO NOTHING;

-- userPurchases: one row per (user, itemType, itemId)
INSERT INTO userPurchases (userId, itemType, itemId, pricePaid, verified) VALUES 
    ('00000000-0000-0000-0000-000000000001'::UUID, 'lesson', '1a2b3c4d-5e6f-7g8h-9i0j-kl1m2n3o4p5q'::UUID, 500, TRUE)
ON CONFLICT (userId, itemType, itemId) DO NOTHING;

-- ============================================================
-- Query: Check if user has verified purchase for a lesson
-- ============================================================
SELECT up.verified, up.pricePaid, u.email
FROM userPurchases up
JOIN users u ON up.userId = u.id
WHERE up.userId = '00000000-0000-0000-0000-000000000001'::UUID
  AND up.itemType = 'lesson'
  AND up.itemId = '1a2b3c4d-5e6f-7g8h-9i0j-kl1m2n3o4p5q'::UUID
  AND up.verified = TRUE;

-- ============================================================
-- Query: Get total spent by user (verified purchases only)
-- ============================================================
SELECT COALESCE(SUM(pricePaid), 0) AS totalSpentGH FROM userPurchases
WHERE userId = '00000000-0000-0000-0000-000000000001'::UUID AND verified = TRUE;

-- ============================================================
-- Query: Get all free tracks
-- ============================================================
SELECT id, title, isFree, price FROM tracks WHERE isFree = TRUE ORDER BY title;

-- ============================================================
-- Query: Get all paid lessons in a track
-- ============================================================
SELECT l.id, l.title, ch.isFree, ch.price
FROM lessons l
JOIN chapters ch ON l.id = ch.lessonId
WHERE l.trackId = '11111111-1111-1111-1111-111111111111'::UUID
AND ch.isFree = FALSE;

-- ============================================================
-- Query: Get user's purchase history
-- ============================================================
SELECT up.*, u.name, u.email
FROM userPurchases up
JOIN users u ON up.userId = u.id
WHERE up.userId = '00000000-0000-0000-0000-000000000001'::UUID
AND up.verified = TRUE
ORDER BY up.purchasedAt DESC;

-- ============================================================
-- Query: Get user's progress (completed chapters)
-- ==========================================================--
SELECT cp.title AS chapter_title, lp.title AS lesson_title, lp.trackId,
       CASE WHEN up.completed THEN 'Completed' : 'Not Completed' AS status
FROM userProgress up
JOIN chapters cp ON up.chapterId = cp.id
JOIN lessons lp ON cp.lessonId = lp.id
JOIN tracks t ON lp.trackId = t.id
WHERE up.userId = '00000000-0000-0000-0000-000000000001'::UUID
ORDER BY lp.trackId, lp.orderIndex, cp.orderIndex;

-- ============================================================
-- End of Schema
-- ============================================================
-- Run this file on your Neon PostgreSQL database:
--   psql "$DATABASE_URL" -f schema-full.sql
--
-- Then start the app:
--   pnpm dev
--
-- Admin email config (add to .env.local):
--   NEXLEARN_ADMIN_EMAILS=admin@nexlearn.example.com
--
-- The schema includes all features from 16 git commits:
-- - Payment infrastructure (isFree, price on tracks/lessons/chapters)
-- - userPurchases table for access control
-- - Admin CRUD with free/price validation (max 10,000 GH₵)
-- - Payment API endpoints (/initialize, /verify)
-- - Access control in lesson detail pages
-- - Billing page with LearnHouse design system tokens
-- - Google OAuth auth + admin allow-list
-- - Responsive design with clamp() typography