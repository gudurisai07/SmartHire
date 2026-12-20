# AI-Powered Smart Recruitment & Talent Management System

## 📌 Project Overview

SmartHire is an AI-powered recruitment and talent management platform designed to simplify the hiring process. It connects candidates and recruiters through resume analysis, job matching, application screening, candidate shortlisting, and interview management.

The frontend is developed using React.js, the backend uses Java and Spring Boot REST APIs, and MySQL is used for database management.

## 📱 Expo Android app

The native Expo app lives in `mobile/` and shares this repository, the existing Spring Boot API, and its configured database/file storage. It includes candidate job search, applications and profile/resume uploads, plus recruiter job and applicant management.

```powershell
cd mobile
npm install
npx expo start --go
```

Set `EXPO_PUBLIC_API_URL` in `mobile/.env` when using a different backend. The default points to the deployed SmartHire API. For local development, use `http://10.0.2.2:8081` from the Android emulator or the computer's LAN IP from a physical phone; the backend must be reachable from the device. Do not put credentials or other secrets in `EXPO_PUBLIC_*` variables.

To create Android builds with EAS, sign in to an Expo account and link the project when prompted:

```powershell
cd mobile
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform android --profile production
```

The `preview` profile produces an installable APK; `production` produces an Android App Bundle (AAB). EAS builds require Expo account access and a completed cloud build before an installable artifact is available.

### Publish mobile updates without reinstalling

The mobile app is configured for EAS Update. After installing a new preview APK that includes `expo-updates`, JavaScript, styling, and asset changes can be sent to the app without installing another APK. The app downloads updates on launch and applies them after it restarts.

For changes on the `sai07` branch, commit your work and run this from the repository root:

```powershell
.\mobile\publish-preview.ps1
```

The helper checks that the worktree is clean and that you are signed in to Expo, asks for a message, pushes `sai07`, then publishes to the `preview` channel. It uses your local Expo login; no Expo token is stored in this repository or GitHub. Alternatively, publish manually from `mobile/` with `npx eas-cli@latest update --channel preview --message "Describe the update" --environment preview --platform android`.

Changes to native dependencies, Expo SDK versions, app permissions, or native app configuration still require a new preview APK. The OTA helper is intended for JavaScript, styles, and assets.

An Expo Workflow at `mobile/.eas/workflows/android-preview-build.yml` also starts an Android preview APK build for every push to `sai07` that changes `mobile/`. Link this GitHub repository to the Expo project once in the Expo dashboard under **Project settings → GitHub**. A completed build creates an APK download; it does not install the APK on your phone. Use OTA updates for JavaScript and UI changes that should arrive without reinstalling.

## 🚀 Features

### 👨‍🎓 Candidate Module
- Candidate registration and login
- Profile management and resume upload
- Resume analysis fills missing profile fields from explicit resume facts, including phone, education history, experience, years of experience, summary, and skills; existing profile details are preserved for review and editing on web and mobile
- Browse and apply for jobs
- AI-based resume analysis and improvement
- AI-powered job matching
- AI-generated interview questions
- Audio and video mock interviews
- Speech-to-text transcription
- Interview evaluation and reports
- Private AI career assistant with saved chat history

### 🏢 Recruiter Module
- Recruiter registration and company profile management
- Create, update, and manage job postings
- View and manage job applicants
- AI-powered application screening
- Candidate ranking and automatic shortlisting
- Interview scheduling
- Email notifications
- Private AI hiring assistant with saved chat history

### Role-specific AI chat assistants

Candidates and recruiters have separate authenticated chat endpoints and separate conversation tables: `candidate_chat_messages` and `recruiter_chat_messages`. Each saved exchange belongs to its signed-in account; history is limited to the latest 30 exchanges, and up to 8 earlier exchanges are used as context for a reply. Both assistants use the server-side `GEMINI_API_KEY` and `GEMINI_MODEL` settings, independently of the provider configured for other AI tools. Keep the API key only in backend/Render environment settings; never put it in website or mobile environment variables. The assistants do not change profiles, applications, or hiring decisions. Hibernate creates or updates the chat tables on backend startup (`spring.jpa.hibernate.ddl-auto=update`).

### 🛠️ Admin Module
- Admin dashboard
- User management
- Recruitment analytics
- Monitor platform activities

## 🧰 Technologies Used

**Frontend**
- React.js
- JavaScript
- Vite
- CSS

**Backend**
- Java
- Spring Boot
- Spring Web (REST APIs)
- Spring Data JPA
- Hibernate

**Database**
- MySQL for local development; PostgreSQL (including Supabase) is supported for deployment.
- Cloudinary stores uploaded files when enabled.

**AI Technologies**
- Ollama
- Qwen 2.5
- Faster-Whisper

**Security**
- Spring Security
- JWT Authentication
- Role-Based Authorization

**Development Tools**
- Eclipse IDE
- Visual Studio Code
- Maven
- Postman
- Git and GitHub

## 🏗️ Project Architecture

```text
SmartHire/
│
├── Frontend - React.js
│   └── src/
│
├── Backend - Spring Boot
│   └── src/main/
│       ├── java/
│       └── resources/
│
├── Database - MySQL
│
└── README.md
```

## 🧩 Architecture Components

- **Frontend:** React components provide interfaces for candidates, recruiters, and administrators.
- **Controller Layer:** Handles HTTP requests and exposes REST API endpoints.
- **Service Layer:** Implements business logic for recruitment, applications, AI processing, and interviews.
- **Repository Layer:** Uses Spring Data JPA to perform database operations.
- **Entity Layer:** Defines application data models.
- **Security Layer:** Handles JWT authentication and role-based access.
- **AI Integration:** Uses Ollama for AI-powered features and Faster-Whisper for audio transcription.
- **Database:** MySQL stores user, job, application, resume, and interview information.

## 🔄 Application Workflow

1. Candidates and recruiters register or log in.
2. Candidates complete their profiles and upload resumes.
3. Recruiters create job postings with required skills and qualifications.
4. Candidates browse available jobs and submit applications.
5. AI analyzes resumes against job requirements and generates matching scores.
6. Applicants are ranked based on their screening scores.
7. The highest-scoring candidate or tied candidates are automatically shortlisted.
8. Recruiters review screening results and schedule interviews.
9. Candidates attend interviews and receive evaluation results.

## 📋 Application Screening Workflow

1. Recruiters create job postings with skills, qualifications, experience, and job descriptions.
2. Candidates apply for available jobs.
3. The AI screening system analyzes uploaded resumes or candidate profiles.
4. Matching scores and supporting evidence are generated.
5. Applicants are ranked based on their scores.
6. The highest-scoring candidate or tied candidates are automatically shortlisted.
7. Shortlisted candidates receive email notifications when Gmail is configured.

Unreadable or empty resumes are marked for manual review. Interview scheduling remains the recruiter's decision.

## 🔐 Security

- JWT-based authentication for secure login and API access.
- The database user ID/email remain stable across logins; each login receives a new JWT with a unique `jti`. Access tokens expire after seven days by default and refresh sessions remain valid for 30 days, rotating on use. Web clients use an HttpOnly refresh cookie (`SameSite=None; Secure; Partitioned` for Vercel-to-Render); native mobile clients receive the rotating refresh token in the auth response and store it with Expo SecureStore because React Native fetch cookie authentication is unstable. Keep `JWT_SECRET` stable across backend restarts or existing tokens will be rejected.
- Role-based authorization for Candidates, Recruiters, and Admins.
- Protected APIs based on user roles.
- Secure password handling.
- Database credentials and JWT secrets are kept outside source code.

## 🗄️ Database Configuration

For local development, create the MySQL database:

```sql
CREATE DATABASE hack_01;
```

Configure `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` for your local MySQL instance. The backend also supports PostgreSQL by setting `DB_URL` to a JDBC PostgreSQL connection string; Hibernate detects the database dialect automatically.

Do not commit actual database passwords or other secrets to GitHub.

## ☁️ Deploy with Supabase, Render, Vercel, and Cloudinary

The backend can use Supabase PostgreSQL and private Cloudinary storage while the frontend is deployed separately on Vercel. Local development continues to use MySQL and local file storage by default.

### Supabase database

1. Create a Supabase project and open **Connect** to get the database connection details.
2. Use the Session Pooler connection if your hosting environment cannot connect to Supabase's direct IPv6 endpoint.
3. Configure the Render backend with:
   - `DB_URL`: `jdbc:postgresql://<host>:<port>/<database>?sslmode=require`
   - `DB_USERNAME`: the username from Supabase Connect (pooler usernames can include the project reference).
   - `DB_PASSWORD`: the database password.

The application creates/updates its tables through Hibernate on startup. A new Supabase database starts empty; existing MySQL data is not copied automatically. Keep `spring.jpa.hibernate.ddl-auto=update` for this initial deployment; use reviewed migrations before changing that production behavior.

### Cloudinary file storage

Create a Cloudinary account and set these Render environment variables. Files are uploaded as authenticated assets and are fetched through the backend's authenticated endpoints; do not make resumes, photos, or interview recordings public.

- `FILE_STORAGE_PROVIDER=cloudinary`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Resumes, profile photos, and interview audio/video bytes are stored in Cloudinary. The database stores each user's Cloudinary file reference and resume filename; it does not store the file bytes. Candidate profiles are associated with the authenticated user's email/account, and each candidate has one current resume: uploading another PDF replaces that profile's current resume. Keep the Cloudinary API secret only in Render's environment settings. After adding or changing the Cloudinary variables in Render, redeploy the backend and upload the files again if the existing records point to files that are no longer available.

### Render backend

Create a Render Blueprint from the repository root using [render.yaml](./render.yaml). It configures the Docker service, health check, Cloudinary storage, AI provider failover, and prompts for the Supabase, Cloudinary, CORS, and Ollama settings. Render generates `JWT_SECRET` automatically. The same settings can be entered manually when creating a Docker Web Service with `backend/Dockerfile` and `backend` as the Docker build context.

On Render's free plan, the backend can spin down after inactivity; the first request may take longer while it starts. Use a paid, always-on Render instance when predictable first-request latency is required; changing the plan can incur charges, so select it in Render deliberately rather than relying on periodic keep-alive requests. Render's health check and the web/mobile sign-in and registration screens use `/api/health`, which verifies the database with a small response instead of loading the complete jobs list. SmartHire allows up to 90 seconds for web sign-in and registration requests. If requests remain slow or time out, check Render service logs, database connectivity, and the region/network distance between Render and Supabase.

The backend compresses JSON and other text responses over 1 KB to reduce API transfer size for web and mobile clients. Vercel serves the static frontend through its CDN; API response speed and bandwidth are primarily determined by the Render service, database, and client-to-region network path. The mobile app calls Render directly using `EXPO_PUBLIC_API_URL`.

- `JWT_SECRET`: a unique, random secret (at least 32 bytes); do not use the development default.
- `CORS_ALLOWED_ORIGINS`: comma-separated, exact trusted frontend origins (no trailing slash). Include the Vercel origin and local origins only when using the deployed backend from local development.
- `OLLAMA_BASE_URL`: for Ollama Cloud, use `https://ollama.com`. The backend calls its `/api/chat` endpoint.
- `OLLAMA_API_KEY`: your Ollama Cloud API key. Keep it secret; the backend sends it as a bearer token.
- `OLLAMA_MODEL` and `OLLAMA_INTERVIEW_MODEL`: both default to `deepseek-v4.1-flash:cloud`, a cloud model listed by Ollama. Confirm its availability and current pricing in the [Ollama model catalog](https://ollama.com/library/deepseek-v4.1-flash) before using it.
- `AI_PROVIDER`: primary AI provider (`gemini` or `ollama`); defaults to Gemini.
- `AI_FALLBACK_PROVIDER`: optional second provider (`gemini` or `ollama`). Render uses Ollama as a fallback when Gemini is unavailable; local development leaves this unset. A fallback is used only after provider errors, not to average scores. When enabled, resume and interview text may be sent to either configured provider, so review their data-handling terms and configure both API credentials deliberately.
- `GEMINI_API_KEY`, `GEMINI_MODEL`, and `GEMINI_FALLBACK_MODELS`: Gemini credentials and model selection. The configured fallback model is tried after Gemini quota or availability errors.

Render supplies `PORT` automatically. The Docker image includes Python and the speech dependencies for audio/video transcription; the transcription model is downloaded when first used. Audio answers fall back to the configured Gemini provider if local transcription fails. Mock interviews use browser text-to-speech to read questions aloud, and answer scores evaluate transcript content rather than appearance or voice characteristics. Set optional mail settings (`MAIL_ENABLED`, `MAIL_FROM`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`) only if email notifications are required.

### Vercel frontend

Import the repository into Vercel and set the project **Root Directory** to `frontend`. `frontend/vercel.json` proxies the authentication and password-change endpoints through Vercel so browsers can use the HttpOnly refresh cookie without relying on third-party-cookie access. Other API calls go directly to Render, avoiding an extra proxy hop for large interview recordings. Update the rewrite destinations if the Render service URL changes.

For local development, set `VITE_API_URL` to the backend URL when it is not running at `http://localhost:8081`; Vite proxies `/api/*` through the local frontend origin. The Vercel rewrite also keeps client-side routes available. Ensure the exact production origin is in Render's `CORS_ALLOWED_ORIGINS`, then redeploy the backend. The Render Blueprint includes `https://smart-hire-khaki-theta.vercel.app` and local development origins.

## 📧 Gmail Configuration

Gmail SMTP is used for sending interview scheduling and candidate shortlisting notifications.

- Uses Gmail SMTP for sending emails.
- Requires a Google App Password.
- Email notifications are optional.
- Interview schedules can be saved even when email notifications are disabled.

## ▶️ How to Run the Project

### 1. Start the Backend

Open a terminal in the backend directory:

```bash
cd backend
python -m pip install -r requirements-speech.txt
mvn spring-boot:run
```

The backend uses the `python` command on your PATH for local speech transcription, with a multilingual model and automatic language detection by default. Set `SPEECH_PYTHON_LAUNCHER` and `SPEECH_PYTHON_VERSION` only if you need to select a different interpreter. Make sure MySQL and Ollama are running and the required application settings are configured.

### 2. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed in the terminal. The default Vite development URL is usually:

```text
http://localhost:5173
```

## 🧪 Testing

Postman is used to test backend functionality, including:

- User registration and login
- Job management
- Application management
- Resume processing
- AI-based screening
- Interview workflows

## 🎯 Project Objective

The objective of SmartHire is to simplify recruitment by combining AI-powered resume analysis, job matching, application screening, candidate shortlisting, and interview management in a single platform.
