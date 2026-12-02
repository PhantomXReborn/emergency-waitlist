# Emergency Waitlist (Hospital Triage App)

Assignment #3 – Hospital Triage App.

## Team
- <Your Name>
- <Teammate Name(s)>

## What it does
A triage web app where:

- **Triage staff (admin)** register patients, assign a triage priority, assign doctors/rooms,
  re-triage patients, and mark them `WAITING`, `IN_TREATMENT`, or `DISCHARGED`.
- **Patients** sign in with their first/last name plus a 3-letter code and see their
  severity and an estimated wait time that updates live.

Wait estimates combine minutes already waited with a penalty per higher-severity
patient still ahead in the queue.

## Tech stack
- Node.js + Express (server)
- SQLite via `better-sqlite3` (persistence)
- HTML/CSS/vanilla JS (client)

## Developer setup
1. Install Node.js 18+.
2. `npm install`
3. `npm run seed` — creates `triage.db`, applies `schema.sql`, inserts seed data.
4. `npm start` — runs the server at `http://localhost:3000`.

![Terminal_Script](run_program.png)

Routes:
- `GET /` → landing + patient login
- `GET /admin.html` → admin dashboard
- `GET /patient.html` → patient status
- API under `/api/...`

## User guide

### Patient
1. Open the app and use the **I'm a Patient** card.
2. Enter first name, last name, and the 3-letter code given at intake.
3. Your page shows status and estimated wait; it refreshes every 15 seconds.

### Triage staff / admin
1. Click **Open admin dashboard**.
2. Register a new patient via the form (requires priority **and** doctor per the ERD).
3. The **Current queue** sorts by priority (1 most severe) then arrival time.
4. Use **Status** to move a patient to `IN_TREATMENT` or `DISCHARGED`
   (discharged patients disappear from the queue).
5. Use **Re-triage** to append a new `TriageAssessment` for the patient.

## Database
Mirrors the team ERD: `Priority`, `Patient`, `Doctor`, `Room`, `TriageAssessment`,
`Treatment`, `Prescription`.

Implementation notes:
- `Priority.level` is `VARCHAR` per the ERD, and sorted numerically in SQL with
  `CAST(level AS INTEGER)`.
- `Treatment` and `Prescription` link to `TriageAssessment` via `assessment_id`
  (as in the ERD), so a doctor on those rows is inferred from the assessment.
- The ERD's `Prescription.duration_day` spelling is preserved.
- Two additions to `Patient` to satisfy the assignment brief:
  - `patient_code CHAR(3)` — required for patient sign-in
  - `status` — required to remove treated patients from the waitlist