# SWEETY – Database Design Document

## 1. Database Overview

Sweety uses PostgreSQL to store user information and blood glucose readings.

The initial database design contains two main tables:

1. users
2. glucose_readings

The database will maintain a one-to-many relationship between users and glucose readings.

## 2. Database Configuration

| Property | Value |
|---|---|
| Database | PostgreSQL |
| Version | 18.7 |
| Host | localhost |
| Port | 5432 |
| Database Name | sweety_db |

## 3. Users Table

Table Name: users

This table stores registered user information.

| Column | Data Type | Constraint |
|---|---|---|
| id | SERIAL | Primary Key |
| name | VARCHAR(100) | NOT NULL |
| email | VARCHAR(255) | UNIQUE, NOT NULL |
| password | VARCHAR(255) | NOT NULL |
| created_at | TIMESTAMP | Default CURRENT_TIMESTAMP |

### Responsibilities

- Store user registration details.
- Maintain a unique email for each account.
- Store hashed passwords.
- Identify each user using a unique ID.

## 4. Glucose Readings Table

Table Name: glucose_readings

This table stores the glucose readings recorded by users.

| Column | Data Type | Constraint |
|---|---|---|
| id | SERIAL | Primary Key |
| user_id | INTEGER | Foreign Key, NOT NULL |
| glucose_value | INTEGER | NOT NULL |
| reading_slot | VARCHAR(30) | NOT NULL |
| reading_date | DATE | NOT NULL |
| created_at | TIMESTAMP | Default CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | Default CURRENT_TIMESTAMP |

### Responsibilities

- Store glucose values.
- Identify the user who created each reading.
- Store the reading date.
- Store the reading slot.
- Track record creation and updates.

## 5. Reading Slot Values

The application supports four reading slots.

| Value | Description |
|---|---|
| before_breakfast | Before Breakfast |
| after_breakfast | After Breakfast |
| before_dinner | Before Dinner |
| after_dinner | After Dinner |

Only these four values are permitted.

## 6. Table Relationships

Relationship: One-to-Many

- One user can have multiple glucose readings.
- Each glucose reading belongs to one user.
- The user_id column references the id column in users.

Foreign Key:

glucose_readings.user_id → users.id

When a user is deleted, their associated glucose readings should also be deleted using ON DELETE CASCADE.

## 7. Database Constraints

The following constraints must be implemented.

### 7.1 User Constraints

- User ID must be unique.
- Email must be unique.
- Name cannot be empty.
- Password cannot be empty.

### 7.2 Glucose Value Constraints

- Minimum value: 40.
- Maximum value: 600.
- Only integer values are accepted.

### 7.3 Reading Slot Constraints

Only the following values are accepted:

- before_breakfast
- after_breakfast
- before_dinner
- after_dinner

### 7.4 Duplicate Reading Prevention

A user cannot have two readings for the same date and reading slot.

This will be prevented using a composite UNIQUE constraint on:

- user_id
- reading_date
- reading_slot

Because only four reading slots are allowed, this also limits each user to four readings per day.

### 7.5 Date Constraints

- Future reading dates are not allowed.
- The backend must validate reading dates before insertion or updating.
- The database should also enforce the date restriction where appropriate.

## 8. Database Indexing

Indexes will be created to improve common queries.

Recommended indexes:

- user_id
- reading_date

These will help retrieve a user's reading history and generate reports efficiently.

## 9. Report Calculations

The application will calculate reports using PostgreSQL aggregate functions.

### Minimum

MIN(glucose_value)

Returns the lowest recorded value.

### Maximum

MAX(glucose_value)

Returns the highest recorded value.

### Average

AVG(glucose_value)

Returns the average glucose value.

The result must be displayed with one decimal place.

### Reading Count

COUNT(*)

Returns the total number of readings.

## 10. Report Date Ranges

### Daily Report

Retrieve readings for the selected date.

### Current-Month Report

Retrieve readings from the first day of the current month up to the current date.

### Previous-Month Report

Retrieve readings from the first day of the previous month up to, but not including, the first day of the current month.

## 11. Database Security

- Use parameterized SQL queries.
- Never store plain-text passwords.
- Restrict reading access using the authenticated user's ID.
- Protect user information.
- Store database credentials in environment variables.
- Never upload actual database credentials to GitHub.

## 12. Database Development Plan

1. Create the sweety_db database.
2. Create the users table.
3. Create the glucose_readings table.
4. Add primary and foreign keys.
5. Add validation constraints.
6. Add unique constraints.
7. Add useful indexes.
8. Test database operations.

---

End of Database Design Document