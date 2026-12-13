# Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata.
Users register, browse upcoming events, search and filter them, book tickets and
cancel bookings. Administrators manage events and seat inventory.

* **Backend:** Python, Django, Django REST Framework, Simple JWT, SQLite
* **Frontend:** React (Vite), Tailwind CSS, HTML5, CSS3

## Features

* Register and log in with JWT authentication; roles are `admin` and `user`
* Events: create, update, delete, add seats (admin only); list and search for everyone signed in
* Search by name/venue, category, date range and price range
* Booking with a chosen ticket quantity; seats update automatically
* My Bookings with cancellation (owner only, before the event starts, never twice)

## Business rules enforced (backend)

* Event codes are unique (case-insensitive); duplicates on create or update are rejected
* Ticket count must be a whole number >= 1 and <= seats available; seats stay unchanged on failure
* Events that have started cannot be booked
* Each booking stores user, event, tickets, unit price at booking time, total price, booked-at time and status
* Only the booking's owner can cancel, only before the event starts; cancelling returns the seats

## API

|Method|Endpoint|Access|
|-|-|-|
|POST|`/api/auth/register`, `/api/auth/login`|public|
|GET|`/api/auth/me`|signed in|
|GET|`/api/events`, `/api/events/search`, `/api/events/:id`|signed in|
|POST|`/api/events`|admin|
|PUT/PATCH/DELETE|`/api/events/:id`|admin|
|POST|`/api/events/:id/add-seats` `{ "seats": 50 }`|admin|
|POST|`/api/events/:id/book` `{ "tickets": 2 }`|signed in|
|GET|`/api/bookings/me`|signed in|
|POST|`/api/bookings/:id/cancel`|booking owner|

Search parameters: `q`, `name`, `venue`, `category`, `date\_from`, `date\_to`, `min\_price`, `max\_price`.

## Run locally

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\\Scripts\\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed\_demo      # optional: demo accounts + sample events
python manage.py runserver      # http://127.0.0.1:8000
```

Demo logins from `seed\_demo`: `admin` / `Admin@12345` and `demo` / `Demo@12345`.
Create your own admin with `python manage.py createsuperuser`.

### Frontend

```bash
cd frontend
npm install
npm run dev                     # http://localhost:5173 (proxies /api to Django)
```

## Tests

```bash
cd backend
python manage.py test -v 2
```

### Test cases

The suite contains **74 automated tests** across three apps, covering success paths, validation failures and permission rules.

**Authentication** (`accounts/tests.py`)

* *Register*

  * register creates regular user and returns tokens
  * register cannot grant admin rights
  * duplicate username is rejected case insensitively
  * duplicate email is rejected
  * weak password is rejected
  * missing fields are rejected
* *Login*

  * login with username returns tokens and user
  * login with email
  * wrong password returns 401
  * missing credentials return 400
  * admin role is reported
* *Token Auth*

  * protected endpoint requires token
  * access token from login authenticates requests
  * garbage token is rejected
  * refresh token issues new access token

**Events** (`events/tests.py`)

* *Event Api*
* *Create Event*

  * admin can create event
  * event code is normalised to uppercase
  * regular user cannot create event
  * anonymous cannot create event
  * duplicate event code is rejected
  * duplicate event code is case insensitive
  * invalid values are rejected
  * required fields
* *List And Detail*

  * list requires authentication
  * list returns only upcoming events in date order
  * admin can include past events
  * include past is ignored for regular users
  * event exposes sold out and started flags
  * retrieve event
  * retrieve missing event is 404
* *Search*

  * search by name
  * search by venue
  * free text query matches name or venue
  * search by category
  * invalid category is rejected
  * search by price range
  * invalid price is rejected
  * search by date range
  * search by datetime range
  * invalid date is rejected
  * filters combine
  * search excludes past events
  * list endpoint accepts the same filters
  * search requires authentication
* *Update And Delete*

  * admin can update event
  * update may keep the events own code
  * update to another events code is rejected
  * regular user cannot update or delete
  * admin can delete event
  * delete missing event is 404
* *Add Seats*

  * admin can add seats
  * regular user cannot add seats
  * invalid seat counts are rejected
  * unknown event is 404

**Bookings** (`bookings/tests.py`)

* *Booking*
* *Book Tickets*

  * successful booking is recorded and seats decrease
  * total uses ticket price at time of booking
  * can book all remaining seats then event is sold out
  * invalid ticket counts are rejected and seats unchanged
  * more tickets than seats is rejected and seats unchanged
  * past event cannot be booked
  * unknown event is 404
  * booking requires authentication
  * multiple users share the same inventory
* *My Bookings*

  * lists only the current users bookings newest first
  * requires authentication
  * can cancel flag is false once event started
* *Cancel Booking*

  * owner can cancel and seats are restored
  * booking cannot be cancelled twice
  * other users cannot cancel the booking
  * admins cannot cancel other users bookings
  * cannot cancel after event has started
  * unknown booking is 404
  * cancel requires authentication
  * freed seats can be booked again

### Test report

TODO: run the command above and paste the actual test results here, for example:

```text
Ran 74 tests in 3.456ss

OK
```

## Screenshots

**Login**
!\[Login](screenshots/01-login.png)

**Events dashboard**
!\[Events](screenshots/02-events.png)

**My bookings**
!\[My bookings](screenshots/03-my-bookings.png)

**Admin: manage events**
!\[Admin](screenshots/04-admin.png)

## My AI Usage

**Tools used:** Claude (Anthropic) via claude.ai, and GitHub Copilot.

**How I used them:**

* Claude helped generate the initial implementation from the assessment PDF, including the Django backend, automated tests, and the React/Tailwind frontend.
* GitHub Copilot was used as an additional coding assistant for code suggestions, understanding code, and improving development productivity.
* I reviewed the generated code and worked with the project to understand its structure, functionality, and business logic.
* I used the README to document the project's features, technologies, API endpoints, and instructions for running the application.

**Reflection:**

Using AI tools like Claude and GitHub Copilot made the development process faster and helped me understand different parts of the full-stack application. Claude was especially useful for generating the initial project structure and implementation, while GitHub Copilot provided additional assistance during coding.

However, I learned that AI-generated code should not be accepted blindly. It is important to understand the code, review the implementation, run tests, and verify that the application follows the required business rules.

This experience helped me learn how to use AI as a development assistant rather than depending on it completely. I also realized that understanding the code and being able to explain the decisions behind it is just as important as completing the implementation.

Overall, AI helped improve my productivity, but reviewing, testing, and understanding the final solution remain important responsibilities of the developer.

AI chat history is in the [`prompts/`](prompts/) folder, exported as-is.

