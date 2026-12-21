# Sweety - Blood Glucose Tracking Application

## 1. Project Overview

Sweety is a web application for recording, managing, and reviewing blood glucose readings. Users can securely manage their readings and view daily and monthly summaries.

## 2. Features

- User registration and login.
- Password hashing with bcrypt.
- JWT authentication for protected endpoints.
- Create, view, update, and delete glucose readings.
- Four daily reading slots: `before_breakfast`, `after_breakfast`, `before_dinner`, and `after_dinner`.
- Glucose values are whole numbers from 40 to 600.
- Past dates are allowed; future dates are rejected.
- Duplicate readings for the same user, date, and slot are prevented.
- A maximum of four readings per user per day.
- Daily, current-month, and previous-month reports.
- Reports show minimum, maximum, average (one decimal place), and total reading count.

## 3. Technology Stack

- Frontend: React and Vite.
- Backend: Node.js and Express.
- Database: PostgreSQL.
- Backend libraries: `pg`, `bcrypt`, `jsonwebtoken`, `dotenv`, and `cors`.
- Development tools: `nodemon` for the backend and Oxlint for the frontend.

## 4. Project Structure

```text
Kenpath-Sweety/
|-- client/
|   |-- public/
|   |-- src/
|   |   |-- api.js
|   |   |-- App.jsx
|   |   |-- Dashboard.jsx
|   |   |-- Reports.jsx
|   |   |-- App.css
|   |   |-- Dashboard.css
|   |   |-- Reports.css
|   |   |-- index.css
|   |   `-- main.jsx
|   |-- index.html
|   |-- package.json
|   `-- vite.config.js
|-- database/
|   `-- schema.sql
|-- docs/
|   |-- API.md
|   |-- ARCHITECTURE.md
|   |-- DATABASE.md
|   `-- PRD.md
|-- server/
|   |-- authController.js
|   |-- authController.test.js
|   |-- authMiddleware.js
|   |-- authMiddleware.test.js
|   |-- authRoutes.js
|   |-- db.js
|   |-- glucoseController.js
|   |-- glucoseController.test.js
|   |-- glucoseRoutes.js
|   |-- reportController.js
|   |-- reportController.test.js
|   |-- reportRoutes.js
|   |-- reportRoutes.test.js
|   |-- seed.js
|   |-- server.js
|   |-- .env.example
|   `-- package.json
`-- README.md
```

## 5. Prerequisites

- Windows PowerShell.
- Node.js 20.19.x or 22.12 or later, as required by the installed Vite version.
- npm.
- PostgreSQL 18.7, as specified in the database design document, with the `createdb` and `psql` command-line tools available.

## 6. Installation and Setup

### Create the database

From the project root, create the database and apply the schema:

```powershell
Set-Location D:\Kenpath-Sweety
createdb -U postgres sweety_db
psql -U postgres -d sweety_db -f .\database\schema.sql
```

Run the schema command against a new database. If `sweety_db` already exists and has the schema, skip these database creation commands.

### Install backend dependencies and configure the environment

```powershell
Set-Location D:\Kenpath-Sweety\server
npm install
Copy-Item .env.example .env
notepad .env
```

Use `server/.env.example` as the guide for the local database settings and JWT configuration. Enter your own values in `server/.env`; do not add those values to this README or commit the `.env` file.

### Install frontend dependencies

```powershell
Set-Location D:\Kenpath-Sweety\client
npm install
```

## 7. Database Seed

Run the seed script from the server directory to create or refresh the demo user and add sample readings for the current and previous months. Existing readings for the same user, date, and slot are skipped.

```powershell
Set-Location D:\Kenpath-Sweety\server
npm run seed
```

After running the seed command, use the demo credentials listed in Section 11 to log in.

## 8. Running the Application

Open two PowerShell terminals after completing setup.

**Terminal 1 - Backend**

```powershell
Set-Location D:\Kenpath-Sweety\server
npm run dev
```

**Terminal 2 - Frontend**

```powershell
Set-Location D:\Kenpath-Sweety\client
npm run dev
```

Open the frontend at [http://localhost:5173/](http://localhost:5173/). The backend API base URL is `http://localhost:5000/api`.

## 9. API Endpoints

Glucose and report endpoints require a JWT Bearer token. Users can access only their own readings.

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/glucose` | Protected |
| POST | `/api/glucose` | Protected |
| GET | `/api/glucose/:id` | Protected |
| PUT | `/api/glucose/:id` | Protected |
| DELETE | `/api/glucose/:id` | Protected |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Protected |
| GET | `/api/reports/current-month` | Protected |
| GET | `/api/reports/previous-month` | Protected |

## 10. Running Tests

Run the backend test suite from the server directory:

```powershell
Set-Location D:\Kenpath-Sweety\server
npm test
```

The current backend test suite passes all 25 tests.

## 11. Demo Account

- Email: sweety.demo@example.test
- Password: SweetyDemo2026!

## 12. Notes

### Assumptions

- Date validation uses the Node.js UTC date, while monthly reports and seed dates use PostgreSQL `CURRENT_DATE`; deployment assumes these calendar dates are aligned.

### Future Improvements

Potential improvements not currently implemented:

- Add PostgreSQL integration tests for date-boundary and duplicate-submission cases.
- Introduce database migrations to track schema changes.
- Add glucose trend charts to the reports page.