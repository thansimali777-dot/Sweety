# SWEETY – Application Architecture

## 1. Architecture Overview

Sweety follows a three-layer architecture.

1. Presentation Layer – React
2. Application Layer – Node.js and Express
3. Data Layer – PostgreSQL

Each layer has a separate responsibility.

## 2. Technology Responsibilities

### Frontend – React

Responsible for:
- Displaying application pages.
- Collecting user input.
- Sending API requests.
- Displaying backend responses.
- Showing validation and error messages.

### Backend – Node.js and Express

Responsible for:
- Handling API requests.
- User authentication.
- Password hashing.
- Validating glucose readings.
- Performing CRUD operations.
- Generating reports.
- Communicating with PostgreSQL.

### Database – PostgreSQL

Responsible for:
- Storing user accounts.
- Storing glucose readings.
- Maintaining relationships.
- Preventing duplicate readings.
- Retrieving data for reports.

## 3. Application Data Flow

1. User performs an action in React.
2. React sends an HTTP request to the backend.
3. Express receives the request.
4. Authentication middleware verifies protected requests.
5. The controller processes the request.
6. The database module executes SQL queries.
7. PostgreSQL returns the result.
8. Express sends a JSON response.
9. React updates the interface.

## 4. Backend Module Structure

The backend will be divided into the following modules.

### Authentication Module

Files:
- authRoutes.js
- authController.js

Responsibilities:
- User registration.
- User login.
- Password hashing.
- JWT generation.

### Glucose Module

Files:
- glucoseRoutes.js
- glucoseController.js

Responsibilities:
- Add glucose readings.
- View glucose readings.
- Update glucose readings.
- Delete glucose readings.
- Validate glucose values and dates.

### Reports Module

Files:
- reportRoutes.js
- reportController.js

Responsibilities:
- Daily reports.
- Current-month reports.
- Previous-month reports.
- Statistical calculations.

### Middleware Module

File:
- authMiddleware.js

Responsibilities:
- Read JWT tokens.
- Verify authentication.
- Identify the logged-in user.
- Protect private API endpoints.

### Database Configuration

File:
- db.js

Responsibilities:
- Connect Node.js to PostgreSQL.
- Provide database access to controllers.

## 5. Frontend Module Structure

The React frontend will contain:

### Pages
- Login
- Register
- Dashboard
- Add Reading
- Reading History
- Reports

### Components
- Navigation
- Reading Form
- Reading List
- Statistics Cards
- Report Summary

### Services
- Authentication API
- Glucose API
- Reports API

Services will handle communication between React and Express.

## 6. Authentication Workflow

### Registration

1. User submits registration details.
2. Backend validates the details.
3. Backend hashes the password using bcrypt.
4. User information is saved in PostgreSQL.
5. Backend returns a successful registration response.

### Login

1. User submits email and password.
2. Backend finds the user by email.
3. bcrypt compares the password.
4. Backend generates a JWT token.
5. Frontend stores the authentication token securely.
6. User accesses protected pages.

### Protected API Requests

1. Frontend sends the JWT token with the request.
2. Authentication middleware verifies the token.
3. Backend identifies the logged-in user.
4. The controller processes the request for that user.

## 7. Database Communication

The backend will use the PostgreSQL package `pg`.

A shared database connection pool will be configured in db.js.

Controllers will execute parameterized SQL queries through this connection.

## 8. Error Handling

The backend should handle:

- Invalid input.
- Authentication errors.
- Missing records.
- Duplicate readings.
- Database errors.
- Unexpected server errors.

Errors should be returned as clear JSON responses with suitable HTTP status codes.

## 9. Security Architecture

- Passwords are hashed using bcrypt.
- JWT protects private endpoints.
- SQL queries use parameters.
- Users can access only their own records.
- Environment variables store sensitive configuration.
- Backend validation is mandatory.

## 10. Application Architecture Diagram

React Frontend
       |
       | HTTP / JSON
       |
Express Backend
       |
       | Authentication Middleware
       |
Controllers
       |
       | SQL Queries
       |
PostgreSQL Database

## 11. Development Principle

The application will be developed module by module.

Each module must be implemented, tested and understood before moving to the next module.

Code should remain simple, readable, structured and easy to maintain.

---

End of Architecture Document