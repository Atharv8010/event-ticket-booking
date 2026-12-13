
# Ticket Booking: Event Ticket Booking System

A full-stack event ticket booking application built for the Incubyte TDD kata. Users can register, log in, 
browse and search upcoming events, book tickets, and cancel eligible bookings. Administrators can create, update, and delete events, and manage available seats.

**Author:** Atharv Divekar  


## Contents

- [Tech Stack]
- [Features]
- [Business Rules]
- [API Reference]
- [Getting Started]
- [Running Tests]
- [Test Report]
- [Screenshots]
- [Technical Decisions]
- [Known Limitations]
- [My AI Usage]<img width="959" height="414" alt="Screenshot 2026-12-13 185520" src="https://github.com/user-attachments/assets/830d1efa-5a37-47a9-a36a-09664925e446" />
<img width="958" height="413" alt="Screenshot 2026-12-13 185509" src="https://github.com/user-attachments/assets/2c8b7ddc-209d-4de8-bb7a-ef8f8188df8d" />


## Tech Stack

| Area | Technologies |
|---|---|
| Backend | Node.js, TypeScript, Express |
| Database | PostgreSQL, `pg` |
| Authentication | JWT, bcryptjs |
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Testing | Jest, Supertest |

## Features

### User
- Register and log in.
- Browse upcoming events.
- Search and filter events by name, venue, category, date, and price.
- Book multiple tickets.
- View booking history.
- Cancel eligible bookings.

### Administrator
- Create, edit, and delete events.
- Add seats to existing events.
- Manage event details through the admin dashboard.

### Additional
- Role-based access control.
- Responsive user interface.
- Loading, error, and empty states.
- Separate development and test databases.

## Business Rules

- Event codes must be unique.
- Ticket quantity must be a positive whole number and cannot exceed available seats.
- Past events cannot be booked.
- Each booking stores its ticket quantity, total price, booking time, and status.
- Only the booking owner can cancel it.
- Bookings can only be cancelled before the event starts.
- A booking cannot be cancelled more than once.
- Cancelling a booking restores the corresponding seats.
- Events with existing bookings cannot be deleted.

## API Reference

All endpoints except registration and login require a valid JWT.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Log in |
| GET | `/api/events` | User | Get upcoming events |
| GET | `/api/events/search` | User | Search and filter events |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| POST | `/api/events/:id/add-seats` | Admin | Add seats |
| POST | `/api/events/:id/book` | User | Book tickets |
| GET | `/api/bookings/me` | User | View personal bookings |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel a booking |

**Common HTTP status codes:** `400` Bad Request, `401` Unauthorized, `403` Forbidden, `404` Not Found, and `409` Conflict.

## Getting Started

### Prerequisites

- Node.js 18 or newer
- PostgreSQL 14 or newer
- npm

### 1. Clone the repository

```bash
git clone https://github.com/Atharv8010/event-ticket-booking.git
cd event-ticket-booking
```

### 2. Create the databases

Create separate databases for development and testing:

```sql
CREATE DATABASE event_ticket_booking;
CREATE DATABASE event_ticket_booking_test;
```

Apply the database schema to both:

```bash
psql -d event_ticket_booking -f backend/src/db/schema.sql
psql -d event_ticket_booking_test -f backend/src/db/schema.sql
```

### 3. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=3000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/event_ticket_booking
TEST_DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/event_ticket_booking_test
JWT_SECRET=your_secret_key
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password
```

Replace the example credentials with your local values.

Start the backend:

```bash
npm run dev
```

To create the admin account and sample events, run the seed script as configured in the project:

```bash
npm run seed
```

### 4. Configure the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` and the backend at `http://localhost:3000`.

The Vite development server proxies API requests to the backend. Start the backend before using the frontend.

### 5. Try the application

- Log in using the admin credentials configured in the backend `.env` file.
- Register a normal user account to test event booking and cancellation.

## Running Tests

Run the backend tests:

```bash
cd backend
npm test
```

The test suite uses the separate `event_ticket_booking_test` database through `TEST_DATABASE_URL`.

**Important:** Make sure this variable points to the test database. Tests may clear database records during execution.

If the coverage script is configured in `backend/package.json`, run:

```bash
npm run test:coverage
```

## Test Report

Test Suites: 28 passed, 28 total
Tests:       276 passed, 276 total
Snapshots:   0 total
Time:        72.781 s, estimated 95 s
Ran all test suites.


Include:
- Total test suites passed.
- Total tests passed and failed.
- Overall code coverage, if available.


## Technical Decisions

- **Layered backend architecture:** Routes, controllers, services, and repositories separate HTTP handling, business logic, and database operations.
- **Parameterized SQL queries:** Prevent user input from being directly inserted into SQL statements.
- **Password security:** Passwords are hashed using bcryptjs rather than stored as plain text.
- **JWT authentication:** Tokens are used to authenticate users and enforce role-based access.
- **Booking transactions:** Seat updates and booking creation happen within a database transaction to prevent inconsistent records.
- **Concurrency handling:** Conditional seat updates prevent users from booking more tickets than are available.
- **Safe cancellation:** Booking records are locked during cancellation to prevent seats from being restored more than once.
- **Price consistency:** Each booking stores its total price at the time of booking.

## Known Limitations

- Events are not paginated.
- Authentication tokens are stored in `localStorage`; refresh tokens are not implemented.
- The frontend does not currently have automated tests.
- The event listing and search endpoints show upcoming events only, limiting the ability to manage past events from the admin dashboard.

Review these limitations against the final implementation before submission.

My AI Usage

Write this section so it is true for you. The text below is a draft of what happened. Fix anything that is not accurate, because you will be asked about it in the interview.

Tools used
Claude (Anthropic) in the claude.ai chat. [CHECK which model]
Bee plugin (Incubyte) in Claude Code. [CHECK: say whether you used it, which commands you ran, and on which parts. If you did not run it, delete this bullet and the Bee lines below.]
How I used them

Planning and learning

I asked Claude to explain the kata, suggest a stack, and break the work into slices (S0 to S12 plus the frontend), each with expected behavior. These became a written spec.
I used it as a tutor for concepts: why the app and server are split for testing, why password hashing is needed, how JWT middleware works, why the booking uses a transaction, 
and why concurrent bookings need a conditional UPDATE.

Backend, test first

I worked in red, green, refactor. For each slice I committed the failing tests first, then the code.
I wrote the first tests myself (health check, database connection, login) and the code for the health endpoint, server, database connection, and the login layers.
Claude wrote or drafted most of the test files for the later slices (register, auth middleware, events create, list, update, delete, add-seats, booking, my bookings, cancel, and search)
and the test helpers (clearing tables, creating users, events, bookings, and tokens). I ran them, checked that they failed for the right reason, and fixed my code until they passed.
Claude gave me scaffolds with TODOs for the layers. I filled in the logic for most of them. Claude wrote in full the booking transaction in bookingRepository.ts and the events controller.
Claude reviewed my code and found bugs, for example the wrong token index in the auth middleware, a missing database import and type names in the event repository, and the need to convert NUMERIC values to numbers.

Frontend

Claude wrote the page and component code for the Navbar, route guards, Login, Register, Events, My Bookings, and Admin pages, and the shared Tailwind classes in index.css.
I wired the API files, ran the app, tested every flow by hand, and changed things such as blocking past dates in the admin form.

Other

Claude wrote the seed script and the README draft. I reviewed and edited them.
What I did not use AI for
 :- choosing the stack, the database schema, manual testing.

### Commit and Prompt History

- AI-assisted commits should include the appropriate `Co-authored-by` trailer.
- Complete AI conversation exports are maintained in the root `prompts/` directory as required by the assessment.
- Conversation Link :-https://claude.ai/share/f2183e82-a5be-458d-b15b-ca3bac758289

## Project Structure
```
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── db/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── middleware/
│   │   ├── errors/
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/
│
├── frontend/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── types/
│
├── docs/
│   └── screenshots/
│
├── prompts/
└── README.md
```
<img width="959" height="416" alt="Screenshot 2026-12-13 193300" src="https://github.com/user-attachments/assets/d19f492e-e9e9-4ac0-8fd4-d8e65e60dcf9" />
<img width="959" height="414" alt="Screenshot 2026-12-13 185520" src="https://github.com/user-attachments/assets/ad810bd5-3788-4dc6-aa64-589f7f5c23e6" />
<img width="958" height="413" alt="Screenshot 2026-12-13 185509" src="https://github.com/user-attachments/assets/7bc0861a-db35-4e36-9774-6c01bb0490fe" />
<img width="959" height="412" alt="Screenshot 2026-12-13 185454" src="https://github.com/user-attachments/assets/6ca9f15c-3002-4402-a9bb-b457b03459dc" />
<img width="959" height="415" alt="Screenshot 2026-12-13 185439" src="https://github.com/user-attachments/assets/0f555e2f-df69-4768-a66f-0642fceba408" />
<img width="959" height="416" alt="Screenshot 2026-12-13 193300" src="https://github.com/user-attachments/assets/448413b2-e158-461b-9cd2-0bf125cd56bf" />
<img width="959" height="412" alt="Screenshot 2026-12-13 185454" src="https://github.com/user-attachments/assets/8b7d5ecb-481a-40ae-a050-dec15284c1aa" />
<img width="959" height="415" alt="Screenshot 2026-12-13 185439" src="https://github.com/user-attachments/assets/7b67a3fd-77b8-4905-986b-ed20e7e53b22" />
