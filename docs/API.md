# Sweety – API Documentation

## 1. Base URL

During local development:

`http://localhost:5000/api`

## 2. Authentication

### Register

- **Method:** POST
- **Endpoint:** `/auth/register`
- **Description:** Creates a new user account.

Request body:

```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "password123"
}
```

Successful response (`201 Created`):

```json
{
  "success": true,
  "message": "Registration successful.",
  "user": {
    "id": 1,
    "name": "Test User",
    "email": "test@example.com",
    "created_at": "2026-12-21T00:00:00.000Z"
  }
}
```

The response does not include the password or its hash. Missing fields return
`400`; an already registered email returns `409`.

### Login

- **Method:** POST
- **Endpoint:** `/auth/login`
- **Description:** Authenticates a user and returns a JWT token.

Request body:

```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

Successful response (`200 OK`):

```json
{
  "success": true,
  "message": "Login successful.",
  "token": "JWT_TOKEN",
  "user": {
    "id": 1,
    "name": "Test User",
    "email": "test@example.com"
  }
}
```

Missing fields return `400`; invalid credentials return `401`. The JWT secret
must be configured in the backend environment as `JWT_SECRET`.

Protected endpoints require this header:

`Authorization: Bearer YOUR_JWT_TOKEN`

## 3. Glucose Readings

All glucose endpoints require authentication.

Send the JWT returned by login using the `Authorization: Bearer YOUR_JWT_TOKEN`
header. Users can only view or change their own readings.

### Add a Reading

- **Method:** POST
- **Endpoint:** `/glucose`
- **Description:** Adds a new glucose reading.

Request body:

```json
{
  "glucose_value": 110,
  "reading_slot": "before_breakfast",
  "reading_date": "2026-12-21"
}
```

Allowed reading slots:

- `before_breakfast`
- `after_breakfast`
- `before_dinner`
- `after_dinner`

Validation rules:

- Glucose value must be an integer between 40 and 600.
- Reading date cannot be in the future.
- Only one reading is allowed per slot per day.
- Maximum four readings per day for each user.

Successful requests return `201 Created` with the created reading. Invalid
values, slots, or dates return `400`; duplicate readings return `409`.

### Get All Readings

- **Method:** GET
- **Endpoint:** `/glucose`
- **Description:** Returns the authenticated user's glucose readings.

Returns `200 OK` with a `readings` array.

### Get One Reading

- **Method:** GET
- **Endpoint:** `/glucose/:id`
- **Description:** Returns one reading belonging to the authenticated user.

Returns `200 OK` with the reading, or `404` if it does not exist or belongs to
another user.

### Update a Reading

- **Method:** PUT
- **Endpoint:** `/glucose/:id`
- **Description:** Updates an existing reading belonging to the authenticated user.

Request body:

```json
{
  "glucose_value": 120,
  "reading_slot": "after_breakfast",
  "reading_date": "2026-12-21"
}
```

The same validation rules used when adding a reading also apply when updating it.
Returns `200 OK` with the updated reading. A duplicate date and slot returns
`409`; a missing or other user's reading returns `404`.

### Delete a Reading

- **Method:** DELETE
- **Endpoint:** `/glucose/:id`
- **Description:** Deletes a reading belonging to the authenticated user.

Returns `200 OK` when deleted, or `404` if it does not exist or belongs to
another user.

## 4. Reports

All report endpoints require authentication.

### Daily Report

- **Method:** GET
- **Endpoint:** `/reports/daily?date=2026-12-21`
- **Description:** Returns the authenticated user's glucose statistics and readings for the selected date.
- The `date` parameter is required and must be a valid `YYYY-MM-DD` date.

### Current Month Report

- **Method:** GET
- **Endpoint:** `/reports/current-month`
- **Description:** Returns the authenticated user's statistics and readings from the first day of this month through today.

### Previous Month Report

- **Method:** GET
- **Endpoint:** `/reports/previous-month`
- **Description:** Returns the authenticated user's statistics and readings for the complete previous calendar month.

All report endpoints require the `Authorization: Bearer YOUR_JWT_TOKEN` header.
Invalid daily dates return `400`.

## 5. Report Response Format

Reports return:

```json
{
  "success": true,
  "minimum": 80,
  "maximum": 150,
  "average": 112.5,
  "count": 4,
  "readings": [
    {
      "reading_date": "2026-12-21",
      "reading_slot": "before_breakfast",
      "glucose_value": 80
    }
  ]
}
```

The average is rounded to one decimal place. If there are no readings in the
selected period, the API returns `count: 0`, `readings: []`, and `null` for
minimum, maximum, and average.

## 6. Common HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request data |
| 401 | Authentication required or invalid token |
| 403 | Access denied |
| 404 | Resource not found |
| 409 | Duplicate reading |
| 500 | Internal server error |

## 7. Security

- Passwords must be hashed using bcrypt.
- JWT authentication protects private endpoints.
- Users can access only their own glucose readings.
- Input validation must be performed on the backend.
- Database queries must use parameterized values to prevent SQL injection.