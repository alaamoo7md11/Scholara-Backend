# Scholara — Scholarship Recommendation Platform (Backend)

**Role:** Backend Developer
**Type:** Graduation Project (team project — AI services built by a separate AI team)
**Stack:** Node.js, Express.js, MongoDB (Mongoose), JWT, REST APIs

---

## 1. Project Overview

Scholara is a scholarship recommendation platform that connects students with relevant scholarships. The backend is a production-style Node.js/Express REST API that:

- Serves a React/Next.js frontend
- Stores data in MongoDB Atlas
- Integrates with external Flask-based AI microservices (recommendation engine, CV analyzer, motivation letter analyzer, interview agent) built by a separate AI team
- Handles file storage via Cloudinary
- Sends transactional email via Nodemailer/Gmail SMTP

---

## 2. Deployment / Base URL

| Environment | Base URL |
|---|---|
| Production (Render) | `https://scholara-backend-j62n.onrender.com/api` |
| Local Development | `http://localhost:5000/api` |

Example endpoint: `POST https://scholara-backend-j62n.onrender.com/api/auth/register`

---

## 3. Tech Stack

| Layer             | Technology                          |
|--------------------|--------------------------------------|
| Runtime            | Node.js (v22)                       |
| Framework          | Express.js 4.18                     |
| Database           | MongoDB Atlas via Mongoose 8.0      |
| Authentication     | jsonwebtoken (JWT)                  |
| Password Hashing   | bcryptjs                            |
| Validation         | Joi                                 |
| File Uploads       | Multer + multer-storage-cloudinary  |
| Cloud Storage      | Cloudinary SDK                      |
| Email              | Nodemailer                          |
| Security Headers   | Helmet                              |
| CORS               | cors                                |
| HTTP Client        | Axios (for calling AI microservices)|
| Module System      | ES Modules                          |

---

## 4. Architecture

**Feature-based layered architecture** — each domain lives in its own folder with two files:
- `feature_controller.js` — routing only
- `feature_service.js` — all business logic (`async (req, res, next)` handlers)

```
src/
├── auth/            # Registration, login, email verification, password reset
├── user/             # Profile management
├── scholarship/       # Browsing, filtering, search
├── recommendation/    # AI recommendation integration
├── cv/                # CV upload + AI analysis
├── motivation/         # Motivation letter analysis
├── interview/           # AI interview proxy
├── saved/              # Bookmarking scholarships
├── admin/               # Admin panel & platform stats
├── middlewares/          # auth guard, authorization, validation, error handler
├── Utils/                 # ApiFeatures, AppError, asyncHandler, logger, etc.
├── DB/                     # Mongoose connection, models, seeders
└── config/                  # env accessor, Cloudinary config
```

### Design Patterns Used

| Pattern              | Where |
|-----------------------|-------|
| Service Layer          | All business logic in `*_service.js` |
| Async Wrapper           | `asyncHandler` wraps every route handler |
| Observer (EventEmitter)  | Decouples email sending from the registration flow |
| Singleton                 | Nodemailer transporter created once, reused |
| Strategy                   | `errorHandler` branches dev vs. prod response |
| Factory                     | `authorization(...roles)` generates role-check middleware dynamically |

---

## 5. Core Features Built

### 🔐 Authentication & Authorization
- JWT-based auth with 30-day token expiry
- Email verification required before login (verification link via email)
- Password reset via time-limited (15-min) JWT link sent by email
- Role-based access control (`user` / `admin`) via a middleware factory
- Passwords hashed with bcrypt

### ✅ Validation
- Joi schemas for every mutating endpoint (register, login, forgot/reset password, profile update, scholarship CRUD)
- Centralized `validate(schema)` middleware — returns the first validation error as a 400 response before any business logic runs

### 🎓 Scholarship Browsing
- Paginated, multi-field filtered listing
- Built a **reusable, chainable query-builder utility (`ApiFeatures`)** supporting:
  - Exact-match filtering + comparison operators (`gte`, `gt`, `lte`, `lt`)
  - Case-insensitive multi-field text search
  - Dynamic sorting
  - Field selection
  - Safe pagination (guards against invalid page/limit values)
- Reused across multiple resources to avoid duplicating query logic

### 🤖 AI Microservice Integration (owned the integration layer, not the AI itself)
Integrated 3 external Flask-based AI services (built by a separate AI team) via Axios/REST:
- Scholarship recommendation engine
- CV analyzer
- Motivation letter analyzer
- Interview agent

**Real data-compatibility problems solved:**
- The recommendation service returns a `rank` (1 = best), not a numeric score. Built a `scoreFromRank()` function to normalize rank into an approximate 0–100 compatibility score, keeping the rest of the app's scoring/label logic (`Excellent/Good/Fair/Low Match`) unchanged.
- The `User` model's `fundingType` enum (`Fully`, `Partial`, `Fully / Partial`, `Unknown`) didn't match the newer `Scholarship` model's enum (`fully_funded`, `partially_funded`, `unfunded`, `other`). Built a mapping layer to normalize values when building the AI request payload, without altering the underlying `User` schema.
- The AI service requires an exact match against a fixed field-of-study taxonomy, but `User.major` is free text. Built a **keyword-matching algorithm** (longest-keyword-first) to map free-text input to the correct taxonomy category, avoiding false matches (e.g. "computer science" correctly wins over the shorter substring "science").

### 📄 File Upload & Analysis
- CV/PDF upload via Multer, stored on Cloudinary (not the app server)
- PDF buffer forwarded to the AI analysis service
- Analysis results (score, verdict, status) persisted per user

### 🛡 Admin Panel
- Scholarship CRUD
- User management (list/search/paginate, view, delete)
- Cascading deletes: deleting a user or scholarship removes all related records (recommendations, CV analyses, saved items) in parallel via `Promise.all` — prevents orphaned data
- Platform-wide statistics (total users, motivation letters, recommendations, CV analyses) fetched in parallel
- Per-scholarship analytics: views, saves, and applicant breakdowns by degree level / country / gender

### 💾 Saved Scholarships
- Bookmark system with duplicate-prevention logic

### ❌ Error Handling
- Custom `AppError` class + centralized `errorHandler` middleware
- Different response detail in development vs. production modes

### 📧 Email
- Nodemailer/Gmail SMTP for verification and password-reset emails
- Sending decoupled from the request/response cycle via Node's `EventEmitter` (Observer pattern) so email delivery doesn't block the auth flow

### 🔒 Security Hardening
- Helmet for secure HTTP headers
- CORS configuration
- Environment-variable-based configuration (no secrets hardcoded)

---

## 6. Complete API Reference (All Endpoints)

**Base URL (production):** `https://scholara-backend-j62n.onrender.com/api`
**Base URL (local):** `http://localhost:5000/api`

**Global response shape**
- Success: `{ "success": true, "message": "...", ...data }`
- Error: `{ "success": false, "statusCode": 400, "message": "..." }`

---

### 🔑 Auth — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | None | Register a new user (Joi validated: name, email, password, confirmPassword) |
| GET | `/auth/confirm-email/:token` | None | Verify email via JWT link (expires 15 min) |
| POST | `/auth/login` | None | Login → returns JWT (30-day expiry) + user object. Blocked if email not confirmed |
| POST | `/auth/resend-verification` | None | Resend verification email |
| POST | `/auth/forgot-password` | None | Send password-reset link (JWT, 15-min expiry) |
| POST | `/auth/reset-password/:token` | None | Set new password using the reset token |
| GET | `/auth/me` | Bearer JWT | Get the currently authenticated user |

### 👤 Users — `/api/users`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/users/profile` | Bearer JWT | Get full profile of the authenticated user |
| PUT | `/users/profile` | Bearer JWT | Update profile (name, age, country, educationLevel, major, gpa, fundingType, gender, nationality, languages, skills, certificates, researchPapers, experience). Auto-sets `profileCompleted = true` once age/country/educationLevel/major/gpa + ≥1 language are present |

### 🎓 Scholarships — `/api/scholarships`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/scholarships` | Bearer JWT | List with filtering (`fundingType`, `degree`, `location`, `gender`, `deadlineWithin`), text `search`, and `page`/`limit` pagination — built on a MongoDB aggregation pipeline; expired scholarships auto-excluded; smart degree-match sorting |
| GET | `/scholarships/:id` | Bearer JWT | Get a single scholarship by ID (also logs a `ScholarshipView` for analytics) |

### 💾 Saved Scholarships — `/api/saved`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/saved` | Bearer JWT | List the user's saved scholarships (populated, newest first) |
| POST | `/saved/:scholarshipId` | Bearer JWT | Save a scholarship (atomic existence + duplicate check via `Promise.all`) |
| DELETE | `/saved/:scholarshipId` | Bearer JWT | Remove a saved scholarship |

### 🤖 Recommendations — `/api/recommendations`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/recommendations` | Bearer JWT (requires `profileCompleted`) | Calls the AI recommendation service, normalizes rank→score, stores results with a match label (Excellent/Good/Fair/Low) |
| GET | `/recommendations` | Bearer JWT | Get stored recommendations, populated with scholarship details, sorted by compatibility score |

### 📄 CV — `/api/cv`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/cv/upload` | Bearer JWT | Upload a CV PDF (Multer, field name `cv`, max 5MB) → stored on Cloudinary |
| GET | `/cv/url` | Bearer JWT | Get the stored Cloudinary CV URL |
| POST | `/cv/analyze` | Bearer JWT (requires `profileCompleted` + uploaded CV) | Forwards the PDF to the AI CV-analysis service (3-min timeout); upserts one analysis record per user |
| GET | `/cv/analysis` | Bearer JWT | Get the most recent CV analysis |

### ✍️ Motivation Letter — `/api/motivation`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/motivation/analyze` | Bearer JWT | Forwards a PDF to the AI motivation-analysis service (2-min timeout); saves score/verdict/status, including `"failed"` status on error |

### 🎤 Interview — `/api/interview`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/interview/health` | — | Health-check proxy to the interview AI service |
| POST | `/interview/start` | Bearer JWT | Starts an interview session (forwards JWT + scholarship + recommendations to the AI service) |
| POST | `/interview/answer` | Bearer JWT | Submits an answer (`thread_id`, `answer`) to continue the session |

### 🛡 Admin — `/api/admin`  (all require JWT + `role === "admin"`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/stats` | Platform-wide statistics (users, motivation letters, recommendations, CV analyses) |
| GET | `/admin/users` | Paginated user list, with search |
| GET | `/admin/users/:id` | Single user details |
| DELETE | `/admin/users/:id` | Delete user + cascade-delete related records |
| POST | `/admin/create-admin` | Create a new admin account |
| POST | `/admin/scholarships` | Create a scholarship (Joi validated) |
| PUT | `/admin/scholarships/:id` | Update a scholarship (Joi validated) |
| DELETE | `/admin/scholarships/:id` | Delete a scholarship + cascade-delete related records |
| GET | `/admin/scholarships/:id/stats` | Per-scholarship analytics: views, saves, recommendations, breakdowns by degree/country/gender |

---

## 7. Key Strengths / Talking Points for Interviews

1. **Solved real cross-system data-compatibility issues** — not just wiring up API calls, but reconciling mismatched schemas and data formats between the Node backend and independently-built AI services (rank→score normalization, enum mapping, keyword-based taxonomy matching).
2. **Built reusable infrastructure**, not one-off code — the `ApiFeatures` query builder is used across multiple resources instead of duplicating filter/search/paginate logic per route.
3. **Protected data integrity** — cascading deletes across related collections, parallelized for performance, prevent orphaned records when users or scholarships are removed.
4. **Clean separation of concerns** — layered architecture, centralized validation, and centralized error handling make the codebase easy for a team to extend.
5. **Full authentication lifecycle owned end-to-end** — registration, email verification, login, password reset, and role-based authorization, all production-style (time-limited tokens, hashed passwords, stateless JWT).

---

## 8. CV Bullet Points (Ready to Use)

**Scholara — Scholarship Recommendation Platform**
*Backend Developer | Node.js, Express.js, MongoDB, REST APIs, JWT, Mongoose*

- Developed a scalable RESTful backend using Node.js and Express.js with a feature-based layered architecture and service-layer pattern.
- Implemented JWT authentication and role-based authorization, including email verification, password reset, protected routes, and admin access control.
- Designed and managed MongoDB databases using Mongoose, including User, Scholarship, Recommendation, CV Analysis, Motivation Analysis, Saved Scholarship, and Scholarship View models.
- Built a reusable, chainable query-builder utility for search, multi-field filtering, sorting, and pagination using MongoDB aggregation pipelines — reused across multiple resources.
- Integrated multiple external AI microservices (Flask-based, built by a separate AI team) for scholarship recommendations, CV analysis, motivation letter analysis, and AI-powered interviews via Axios/REST, resolving data-compatibility issues such as normalizing rank-based scores and mapping free-text input to a fixed AI taxonomy.
- Implemented CV and PDF file uploads using Multer, integrated with Cloudinary for cloud storage and retrieval.
- Developed an admin management system for scholarship CRUD, user management, cascading data cleanup on deletion, and platform-wide statistics.
- Implemented centralized Joi request validation, global error handling, custom application errors, and reusable middleware.
- Integrated Nodemailer/SMTP for transactional emails including account verification and password reset workflows.
- Applied backend security practices including Helmet, CORS, bcrypt password hashing, environment-based configuration, and JWT-based access control.

**Short version (one-liner):**
> Built the Node.js/Express backend for Scholara, a scholarship platform integrating external Flask-based AI microservices — resolving real data-mapping challenges between systems, plus JWT auth, role-based access, reusable query utilities, and an admin analytics dashboard.
