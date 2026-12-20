import { pgTable, uuid, text, integer, boolean, timestamp, uniqueIndex, pgEnum } from "drizzle-orm/pg-core";
import type { CurriculumPhase } from "@/lib/curriculum-phases";

// ── User Roles ──────────────────────────────────────────────
export const UserRole = pgEnum("user_role", ["ADMIN", "CREATOR", "STUDENT"]);

// Output type for user role
export type UserRoleOutput = "ADMIN" | "CREATOR" | "STUDENT";

// ── Learning tracks (categories/courses) ────────────────────
export const tracks = pgTable("tracks", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  description: text("description"),
  // Course categorization (freecodecamp-style roadmaps, roadmaps.sh guides, etc.)
  category: text("category").notNull().default("general"), // e.g., "programming", "data-science", "roadmap", "general"
  slug: text("slug").notNull().unique(), // URL-friendly identifier
  trackType: text("track_type").notNull().$type<"internal" | "affiliate">(),
  coverImageUrl: text("cover_image_url"),
  orderIndex: integer("order_index").default(0),
  // Pricing (course-level: free or GH₵ price)
  isFree: boolean("is_free").default(true),
  price: integer("price").default(0), // in Ghana Cedis (GH₵), 0 means free, max 10,000
  // Creator ownership
  creatorId: uuid("creator_id").references(() => users.id, { onDelete: "set null" } as const),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Lesson levels within a track ────────────────────────────
export const lessons = pgTable("lessons", {
  id: uuid("id").primaryKey().defaultRandom(),
  trackId: uuid("track_id").notNull().references(() => tracks.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  coverImageUrl: text("cover_image_url"),
  orderIndex: integer("order_index").default(0),
  // Publishing status
  isPublished: boolean("is_published").default(false),
  // Curriculum phase (foundations, intermediate, advanced, project)
  phase: text("phase").$type<CurriculumPhase>().notNull().default("foundations"),
  // Pricing (lesson-level override, but course-level is primary)
  isFree: boolean("is_free").default(true),
  price: integer("price").default(0), // in Ghana Cedis (GH₵), 0 means free
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Chapters (sections within a lesson) ─────────────────────
export const chapters = pgTable("chapters", {
  id: uuid("id").primaryKey().defaultRandom(),
  lessonId: uuid("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  contentBody: text("content_body"),       // markdown content
  audioUrl: text("audio_url"),             // audio for this chapter
  pdfUrl: text("pdf_url"),                 // downloadable PDF
  meetLink: text("meet_link"),             // Google Meet link
  affiliateLink: text("affiliate_link"),   // Grodigital link
  durationMinutes: integer("duration_minutes").default(0),
  orderIndex: integer("order_index").default(0),
  // Pricing (chapter-level override)
  isFree: boolean("is_free").default(true),
  price: integer("price").default(0), // in Ghana Cedis (GH₵), 0 means free
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── User roles and profiles ─────────────────────────────────
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  email: text("email").unique().notNull(),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  image: text("image"),
  passwordHash: text("password_hash"),
  // Role: ADMIN (portal management), CREATOR (course builder), STUDENT ( learner)
  role: UserRole("role").default("STUDENT"),
  // Admin promotion: auto-set to ADMIN if email matches NEXLEARN_ADMIN_EMAILS
  isAdmin: boolean("is_admin").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── User-course enrollment & progress ───────────────────────
export const enrollments = pgTable("enrollments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  trackId: uuid("track_id").notNull().references(() => tracks.id, { onDelete: "cascade" }),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).defaultNow(),
  progress: integer("progress").default(0), // Percentage (0-100)
  accessGranted: boolean("access_granted").default(false), // Grant access if purchased
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("user_track_enrollment_unique").on(table.userId, table.trackId),
]);

// ── User chapter progress (completion tracking) ─────────────
export const userProgress = pgTable("user_progress", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  chapterId: uuid("chapter_id").notNull().references(() => chapters.id, { onDelete: "cascade" }),
  completed: boolean("completed").default(false),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("user_chapter_unique").on(table.userId, table.chapterId),
]);

// ── User purchases (payment tracking with verification) ─────
export const userPurchases = pgTable("user_purchases", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  itemType: text("item_type").notNull().$type<"track" | "lesson" | "chapter">(),
  itemId: uuid("item_id").notNull(),
  pricePaid: integer("price_paid").notNull(), // in GH₵
  purchasedAt: timestamp("purchased_at", { withTimezone: true }).defaultNow(),
  verified: boolean("verified").default(false),
  // UNIQUE constraint: (userId, itemType, itemId)
}, (table) => [
  uniqueIndex("user_purchase_unique").on(table.userId, table.itemType, table.itemId),
]);

// ── Comments ──
export const comments = pgTable("comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  chapterId: uuid("chapter_id").notNull().references(() => chapters.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Course categories / tags for browsing ───────────────────
export const courseCategories = pgTable("course_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(), // e.g., "programming", "data-science", "roadmap", "design"
  slug: text("slug").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Seed data relations ────────────────────────────────────
export const adminStats = pgTable("admin_stats", {
  id: uuid("id").primaryKey().defaultRandom(),
  totalTracks: integer("total_tracks").default(0),
  totalLessons: integer("total_lessons").default(0),
  totalChapters: integer("total_chapters").default(0),
  totalUsers: integer("total_users").default(0),
  totalRevenue: integer("total_revenue").default(0), // in GH₵
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});