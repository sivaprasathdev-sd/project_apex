# 🚀 Project Apex - Headless API Testing & Monitoring Platform

Project Apex is a modern, collaborative API testing and monitoring platform built with **React**, **Vite**, **Tailwind CSS**, and **Supabase**. It allows developers to create collections, build API requests, configure response assertions, and run test suites either via an interactive UI or headlessly using a CLI runner.

---

## 📋 Features

- **Interactive UI**: Manage API requests, configure query parameters, headers, bodies, and assertions.
- **Assertion Engine**: Verify status codes, check JSON response structures (`json_contains`), and monitor response times (`max_response_time`).
- **Supabase Integration**: Real-time database sync for Collections, Requests, Test Runs, and Test Results with Row-Level Security (RLS).
- **Headless CLI Runner**: Run test suites in CI/CD pipelines (e.g., GitHub Actions) and automatically sync results to your dashboard.

---

## 🛠️ Prerequisites

Make sure you have the following installed:

- **Node.js**: `v18.x` or `v20.x` (Recommended: `v20.11.0` or higher)
- **npm**: `v9.x` or `v10.x`
- **Supabase Account**: A Supabase project with PostgreSQL.

---

## 🚀 Getting Started

### 1. Clone the Repository
If you haven't already:
```bash
git clone <your-repository-url>
cd project_apex
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Supabase Database Schema
1. Log in to your [Supabase Dashboard](https://supabase.com).
2. Open your project, and navigate to the **SQL Editor**.
3. Create a new query, paste the contents of [schema.sql](file:///e:/Sp-project/project_apex/schema.sql), and run it. This will set up the:
   - `profiles` table (automatically synced with Supabase Auth)
   - `collections` table
   - `requests` table
   - `test_runs` table
   - `test_results` table
   - Row-Level Security (RLS) policies for each table.

### 4. Configure Environment Variables
Create a file named `.env` in the root directory:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_KEY=your-supabase-service-role-key-for-cli
```
> ⚠️ **Security Warning:** Never commit `.env` or your service role keys to public repositories. `.env` has been added to your `.gitignore` file.

### 5. Running the Application

#### Development Server (UI)
Start the local Vite development server:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

#### Headless CLI Runner (CI/CD)
To execute test suites directly from the terminal or in a GitHub Actions workflow:
```bash
node cli/cli-runner.js --collection=<your-collection-uuid> --trigger=github_actions
```
*Note: The CLI runner will read requests from the collection, execute them, evaluate assertions, and push the test run results back to your Supabase instance.*

#### Building for Production
To bundle the frontend application for production deployment:
```bash
npm run build
```

---

## 📂 Project Structure

- `src/` - React frontend application, components, and logic.
- `cli/` - Headless runner (`cli-runner.js`) for running tests in terminal/CI.
- `schema.sql` - Database migrations/schema script.
- `.env` - Environment configurations (not committed).
