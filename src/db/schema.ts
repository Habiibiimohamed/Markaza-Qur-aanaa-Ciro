import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const organizations = pgTable('organizations', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  defaultLanguage: text('default_language').notNull().default('om'),
  defaultCurrency: text('default_currency').notNull().default('ETB'),
  logoUrl: text('logo_url'),
  status: text('status').notNull().default('active'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const branches = pgTable('branches', {
  id: serial('id').primaryKey(),
  organizationId: integer('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  country: text('country').notNull().default('Ethiopia'),
  timezone: text('timezone').notNull().default('Africa/Addis_Ababa'),
  currency: text('currency').notNull().default('ETB'),
  deliveryMode: text('delivery_mode').notNull().default('In-Person'),
  phone: text('phone'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name'),
  role: text('role').notNull().default('student'),
  branchId: integer('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  organizationId: integer('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  branchId: integer('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  slug: text('slug').notNull().unique(),
  titleOm: text('title_om').notNull(),
  titleEn: text('title_en').notNull(),
  titleAr: text('title_ar'),
  category: text('category').notNull().default('quran'),
  level: text('level').notNull().default('All Levels'),
  status: text('status').notNull().default('published'),
  orderIndex: integer('order_index').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const admissions = pgTable('admissions', {
  id: serial('id').primaryKey(),
  organizationId: integer('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  branchId: integer('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  applicationNo: text('application_no').notNull().unique(),
  applicantName: text('applicant_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  programInterest: text('program_interest').notNull(),
  status: text('status').notNull().default('pending'),
  submittedByUid: text('submitted_by_uid'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const hifzLogs = pgTable('hifz_logs', {
  id: serial('id').primaryKey(),
  organizationId: integer('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  branchId: integer('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  studentUserId: integer('student_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  logDate: text('log_date').notNull(),
  sabaq: text('sabaq').notNull(),
  sabqi: text('sabqi'),
  manzil: text('manzil'),
  grade: text('grade'),
  teacherRemark: text('teacher_remark'),
  parentNotified: boolean('parent_notified').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const invoices = pgTable('invoices', {
  id: serial('id').primaryKey(),
  organizationId: integer('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  branchId: integer('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  studentUserId: integer('student_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  currency: text('currency').notNull().default('ETB'),
  amountCents: integer('amount_cents').notNull().default(0),
  discountPct: integer('discount_pct').notNull().default(0),
  installmentPlan: text('installment_plan'),
  dueDate: text('due_date').notNull(),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const organizationsRelations = relations(organizations, ({ many }) => ({
  branches: many(branches),
  courses: many(courses),
  admissions: many(admissions),
}));

export const branchesRelations = relations(branches, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [branches.organizationId],
    references: [organizations.id],
  }),
  users: many(users),
  courses: many(courses),
  admissions: many(admissions),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  branch: one(branches, {
    fields: [users.branchId],
    references: [branches.id],
  }),
  hifzLogs: many(hifzLogs),
  invoices: many(invoices),
}));

export const hifzLogsRelations = relations(hifzLogs, ({ one }) => ({
  student: one(users, {
    fields: [hifzLogs.studentUserId],
    references: [users.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  student: one(users, {
    fields: [invoices.studentUserId],
    references: [users.id],
  }),
}));
