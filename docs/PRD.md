# SWEETY – Product Requirements Document (PRD)

**Project Name:** Sweety – Blood Glucose Tracking Application  
**Company:** Kenpath  
**Project Type:** Full Stack Web Application  
**Version:** 1.0  
**Status:** Development Planning  
**Assessment Deadline:** 23 December 2026

---

# 1. Project Overview

Sweety is a web-based blood glucose tracking application that allows users to record, manage and monitor their daily blood glucose readings.

Users can create an account, log in securely, add glucose readings, update or delete existing readings and view reports based on different date ranges.

The application will provide daily, current-month and previous-month reports with statistical information such as minimum, maximum, average glucose levels and total reading count.

The application will have a React frontend, Node.js and Express backend, and PostgreSQL database.

# 2. Project Objectives

The main objectives are:

1. Provide secure user registration and login.
2. Allow users to record daily blood glucose readings.
3. Allow users to view, edit and delete their readings.
4. Prevent invalid and duplicate readings.
5. Generate daily and monthly reports.
6. Display accurate glucose statistics.
7. Maintain secure and organised user data.

# 3. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Frontend Build Tool | Vite |
| Backend | Node.js |
| Backend Framework | Express.js |
| Database | PostgreSQL |
| Password Security | bcrypt |
| Authentication | JWT |
| API Communication | REST API |
| Version Control | Git and GitHub |

# 4. User Roles

## 4.1 Regular User

The application will initially support one user role.

A registered user can:

- Register an account.
- Log in and log out.
- Access their dashboard.
- Add glucose readings.
- View glucose reading history.
- Edit their readings.
- Delete their readings.
- View glucose reports.

Users must only be able to access and manage their own records.

# 5. Functional Requirements

## 5.1 User Registration

The application must allow new users to create an account.

Required fields:

- Name
- Email
- Password

Requirements:

1. All required fields must be provided.
2. Email addresses must be unique.
3. Passwords must be hashed using bcrypt before storing them.
4. User information must be stored in PostgreSQL.
5. Duplicate email registration must be rejected.

## 5.2 User Login

Registered users must be able to log in.

Required fields:

- Email
- Password

Requirements:

1. Check whether the email exists.
2. Compare the entered password with the stored password hash using bcrypt.
3. Generate a JWT token after successful authentication.
4. Return an appropriate error for invalid credentials.
5. Protect private application routes.

## 5.3 Dashboard

After successful login, users should be redirected to the dashboard.

The dashboard should provide:

- Today's glucose readings.
- Total number of readings today.
- Average glucose level.
- Minimum glucose level.
- Maximum glucose level.
- Quick access to add a reading.
- Navigation to reading history and reports.

Statistics should be calculated using the authenticated user's records.

## 5.4 Glucose Reading Management

Users must be able to perform CRUD operations.

### Add Reading

Required fields:

- Glucose value (mg/dL)
- Reading date
- Reading slot

### Reading Slots

The application must support four reading slots:

1. Before Breakfast
2. After Breakfast
3. Before Dinner
4. After Dinner

### View Readings

Users must be able to view their saved glucose readings.

The reading history should display:

- Glucose value.
- Reading date.
- Reading slot.

### Edit Reading

Users must be able to update their existing glucose readings.

The same validation rules used when adding readings must apply when editing.

### Delete Reading

Users must be able to delete their existing glucose readings.

The application should request confirmation before deleting a record.

# 6. Validation Requirements

All important validation must be performed on the backend.

Frontend validation can also be used to improve the user experience.

## 6.1 Glucose Value Validation

- Minimum allowed value: 40.
- Maximum allowed value: 600.
- Only whole numbers are allowed.
- Decimal values are not allowed.
- Empty values are not allowed.

## 6.2 Date Validation

- Future dates are not allowed.
- The reading date must be valid.

## 6.3 Reading Slot Validation

- Only the four defined reading slots are allowed.
- A user cannot create duplicate readings for the same date and slot.
- Each user can have a maximum of four readings per day.

## 6.4 User Data Validation

- A user can only view their own readings.
- A user can only edit their own readings.
- A user can only delete their own readings.
- Unauthenticated users cannot access protected endpoints.

# 7. Reports Module

The application must provide three types of reports.

## 7.1 Daily Report

Displays readings for a selected date.

Calculations:

- Minimum glucose value.
- Maximum glucose value.
- Average glucose value.
- Total number of readings.

## 7.2 Month-to-Date Report

Displays readings from the beginning of the current month up to the current date.

Calculations:

- Minimum glucose value.
- Maximum glucose value.
- Average glucose value.
- Total number of readings.

## 7.3 Previous Month Report

Displays all readings from the previous calendar month.

Calculations:

- Minimum glucose value.
- Maximum glucose value.
- Average glucose value.
- Total number of readings.

## 7.4 Report Calculation Rules

- Minimum: Lowest recorded glucose value.
- Maximum: Highest recorded glucose value.
- Average: Sum of glucose values divided by the number of readings.
- Average must be displayed with one decimal place.
- Reading count: Total number of readings in the selected period.
- If no readings exist, the application must handle the empty result without errors.

# 8. Database Requirements

The application will use PostgreSQL.

Initially, two main tables will be created.

## 8.1 Users Table

Table name: users

| Column | Data Type | Description |
|---|---|---|
| id | SERIAL | Primary key |
| name | VARCHAR | User name |
| email | VARCHAR | Unique email |
| password | VARCHAR | Hashed password |
| created_at | TIMESTAMP | Account creation time |

## 8.2 Glucose Readings Table

Table name: glucose_readings

| Column | Data Type | Description |
|---|---|---|
| id | SERIAL | Primary key |
| user_id | INTEGER | Foreign key referencing users |
| glucose_value | INTEGER | Glucose reading |
| reading_slot | VARCHAR | Reading category |
| reading_date | DATE | Reading date |
| created_at | TIMESTAMP | Record creation time |
| updated_at | TIMESTAMP | Last update time |

## 8.3 Database Relationships

- One user can have multiple glucose readings.
- Each glucose reading belongs to one user.
- The user_id column connects the two tables.
- Deleting a user should handle their associated records appropriately.

A unique database constraint should prevent duplicate readings for the same user, date and reading slot.

# 9. Backend API Requirements

The backend must provide REST API endpoints.

## 9.1 Authentication APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login user |

## 9.2 Glucose APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/glucose | Get readings |
| POST | /api/glucose | Add reading |
| PUT | /api/glucose/:id | Update reading |
| DELETE | /api/glucose/:id | Delete reading |

## 9.3 Report APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/reports/daily | Daily report |
| GET | /api/reports/monthly | Current-month report |
| GET | /api/reports/previous-month | Previous-month report |

All glucose and report endpoints must require authentication.

The backend must return appropriate JSON responses and HTTP status codes.

# 10. Frontend Requirements

The frontend will be developed using React.

## 10.1 Required Pages

### Registration Page
- Name input.
- Email input.
- Password input.
- Register button.
- Link to login.

### Login Page
- Email input.
- Password input.
- Login button.
- Link to registration.

### Dashboard Page
- Glucose statistics.
- Today's readings.
- Quick add-reading action.
- Navigation menu.

### Add Reading Page
- Glucose value input.
- Date selection.
- Reading slot selection.
- Save button.

### Reading History Page
- List of saved readings.
- Edit action.
- Delete action.

### Reports Page
- Daily report.
- Current-month report.
- Previous-month report.
- Statistical results.

## 10.2 User Interface Requirements

- Simple and professional design.
- Responsive layout.
- Clear navigation.
- Appropriate success and error messages.
- Loading indicators when fetching data.
- Confirmation before deleting readings.
- Proper empty states when no readings exist.

# 11. Security Requirements

1. Passwords must never be stored as plain text.
2. Use bcrypt for password hashing.
3. Use JWT for authentication.
4. Validate incoming API requests.
5. Protect private routes.
6. Verify ownership before modifying or deleting records.
7. Store sensitive configuration in environment variables.
8. Never upload the actual .env file to GitHub.
9. Use parameterized SQL queries to prevent SQL injection.

# 12. Testing Requirements

The application must be tested before submission.

## Authentication Testing

- Successful registration.
- Duplicate email registration.
- Successful login.
- Incorrect password.
- Invalid email.
- Accessing protected routes without authentication.

## Glucose Testing

- Add a valid reading.
- Reject values below 40.
- Reject values above 600.
- Reject decimal values.
- Reject future dates.
- Reject duplicate readings for the same slot and date.
- Reject more than four readings per day.
- Update an existing reading.
- Delete an existing reading.
- Prevent access to another user's records.

## Report Testing

- Daily report calculation.
- Current-month report calculation.
- Previous-month report calculation.
- Minimum calculation.
- Maximum calculation.
- Average calculation with one decimal place.
- Reading count.
- Empty report handling.

# 13. Documentation Requirements

The GitHub repository must include:

- README.md
- Database documentation.
- Backend documentation.
- Frontend documentation.
- .env.example
- Installation instructions.
- Application setup instructions.
- API documentation.
- Testing instructions.

The README should explain how to install dependencies, configure PostgreSQL and run the application locally.

# 14. GitHub Requirements

1. Create a public GitHub repository.
2. Push the complete source code.
3. Make regular Git commits during development.
4. Use meaningful commit messages.
5. Include the README and required documentation.
6. Exclude node_modules and sensitive environment files.

# 15. Submission Requirements

The final submission must include:

1. Public GitHub repository link.
2. Screenshots or a 2–3-minute demonstration video.
3. Working frontend and backend.
4. Database setup instructions.
5. Demo user and sample glucose readings.
6. Required documentation.
7. Tests.

The submission will be sent by replying to the assessment email with the repository link and demonstration material.

# 16. Optional Enhancements

These features are not part of the initial mandatory development scope.

They can be implemented after all required features are completed.

1. Pagination for glucose reading history.
2. Charts for glucose trends.
3. Docker configuration.
4. Frontend automated tests.
5. Redis and BullMQ integration.
6. Doctor role.

# 17. Development Phases

| Phase | Work |
|---|---|
| Phase 1 | Project setup and database configuration |
| Phase 2 | Authentication |
| Phase 3 | Glucose CRUD operations |
| Phase 4 | Backend validation |
| Phase 5 | Reports and calculations |
| Phase 6 | React frontend |
| Phase 7 | Frontend and backend integration |
| Phase 8 | Testing and debugging |
| Phase 9 | Documentation and GitHub submission |

# 18. Acceptance Criteria

The application will be considered complete when:

- Users can register and log in.
- Passwords are securely hashed.
- Users can add, view, update and delete glucose readings.
- All glucose validation requirements work correctly.
- Users cannot access other users' records.
- Daily reports work correctly.
- Current-month reports work correctly.
- Previous-month reports work correctly.
- All statistical calculations are accurate.
- Frontend and backend communicate successfully.
- Required tests pass.
- GitHub repository contains the complete project and documentation.

---

**End of Product Requirements Document**