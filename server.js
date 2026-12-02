const path = require('path');
const express = require('express');
const { init } = require('./db');

const app = express();
const db = init();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- helpers ----------
function latestAssessmentForPatient(patientId) {
  return db.prepare(`
    SELECT ta.assessment_id, ta.assessed_at, p.level, p.label, p.target_wait_minutes
    FROM TriageAssessment ta
    JOIN Priority p ON p.priority_id = ta.priority_id
    WHERE ta.patient_id = ?
    ORDER BY ta.assessed_at DESC, ta.assessment_id DESC
    LIMIT 1
  `).get(patientId);
}

// Estimate wait for a patient: minutes already waited vs target,
// plus a rough penalty of target waits for each higher-severity
// patient who arrived before them.
function estimateWaitMinutes(patientId) {
  const row = db.prepare(`
    SELECT p.patient_id, p.arrival_time, pr.level, pr.target_wait_minutes
    FROM Patient p
    JOIN TriageAssessment ta ON ta.assessment_id = (
      SELECT assessment_id FROM TriageAssessment
      WHERE patient_id = p.patient_id
      ORDER BY assessed_at DESC, assessment_id DESC LIMIT 1
    )
    JOIN Priority pr ON pr.priority_id = ta.priority_id
    WHERE p.patient_id = ?
  `).get(patientId);

  if (!row) return null;

  const minutesWaited = Math.max(
    0,
    Math.floor((Date.now() - new Date(row.arrival_time + 'Z').getTime()) / 60000)
  );

  // count higher-severity patients still waiting
  const ahead = db.prepare(`
    SELECT COUNT(*) AS n
    FROM Patient p
    JOIN TriageAssessment ta ON ta.assessment_id = (
      SELECT assessment_id FROM TriageAssessment
      WHERE patient_id = p.patient_id
      ORDER BY assessed_at DESC, assessment_id DESC LIMIT 1
    )
    JOIN Priority pr ON pr.priority_id = ta.priority_id
    WHERE p.status = 'WAITING'
      AND p.patient_id <> ?
      AND (pr.level < ? OR (pr.level = ? AND p.arrival_time < ?))
  `).get(patientId, row.level, row.level, row.arrival_time).n;

  const perPatient = row.target_wait_minutes || 10;
  return Math.max(0, minutesWaited) + ahead * perPatient;
}

// ---------- patient routes ----------
app.post('/api/patient/login', (req, res) => {
  const { first_name, last_name, patient_code } = req.body || {};
  if (!first_name || !last_name || !patient_code) {
    return res.status(400).json({ error: 'First name, last name, and 3-letter code required.' });
  }
  const row = db.prepare(`
    SELECT patient_id, first_name, last_name, status, arrival_time
    FROM Patient
    WHERE first_name = ? AND last_name = ? AND patient_code = ?
  `).get(first_name.trim(), last_name.trim(), patient_code.trim().toUpperCase());

  if (!row) return res.status(404).json({ error: 'No matching patient found.' });

  const assessment = latestAssessmentForPatient(row.patient_id);
  const wait = row.status === 'DISCHARGED' ? 0 : estimateWaitMinutes(row.patient_id);

  res.json({
    patient: row,
    priority: assessment ? { level: assessment.level, label: assessment.label } : null,
    estimated_wait_minutes: wait,
  });
});

app.get('/api/patient/:id/wait', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare(`SELECT patient_id, status FROM Patient WHERE patient_id = ?`).get(id);
  if (!row) return res.status(404).json({ error: 'Patient not found' });
  const wait = row.status === 'DISCHARGED' ? 0 : estimateWaitMinutes(id);
  res.json({ patient_id: id, status: row.status, estimated_wait_minutes: wait });
});

// ---------- admin routes ----------
app.get('/api/admin/queue', (req, res) => {
  const rows = db.prepare(`
    SELECT p.patient_id, p.first_name, p.last_name, p.patient_code,
           p.status, p.arrival_time,
           pr.level, pr.label, pr.target_wait_minutes,
           ta.assessed_at,
           r.room_number
    FROM Patient p
    LEFT JOIN TriageAssessment ta ON ta.assessment_id = (
      SELECT assessment_id FROM TriageAssessment
      WHERE patient_id = p.patient_id
      ORDER BY assessed_at DESC, assessment_id DESC LIMIT 1
    )
    LEFT JOIN Priority pr ON pr.priority_id = ta.priority_id
    LEFT JOIN Room r ON r.room_id = ta.room_id
    WHERE p.status <> 'DISCHARGED'
    ORDER BY COALESCE(pr.level, 6) ASC, COALESCE(ta.assessed_at, p.arrival_time) ASC
  `).all();

  res.json(rows.map(r => ({ ...r, estimated_wait_minutes: estimateWaitMinutes(r.patient_id) })));
});

app.get('/api/admin/priorities', (req, res) => {
  res.json(db.prepare(`SELECT * FROM Priority ORDER BY level ASC`).all());
});

app.get('/api/admin/doctors', (req, res) => {
  res.json(db.prepare(`SELECT * FROM Doctor ORDER BY last_name`).all());
});

app.get('/api/admin/rooms', (req, res) => {
  res.json(db.prepare(`SELECT * FROM Room ORDER BY floor, room_number`).all());
});

app.post('/api/admin/patients', (req, res) => {
  const {
    first_name, last_name, patient_code, date_of_birth,
    priority_id, doctor_id, room_id
  } = req.body || {};

  if (!first_name || !last_name || !patient_code || !date_of_birth) {
    return res.status(400).json({ error: 'first_name, last_name, patient_code, date_of_birth required' });
  }
  if (!/^[A-Za-z]{3}$/.test(patient_code)) {
    return res.status(400).json({ error: 'patient_code must be 3 letters' });
  }

  const tx = db.transaction(() => {
    const info = db.prepare(`
      INSERT INTO Patient (first_name, last_name, patient_code, date_of_birth)
      VALUES (?, ?, ?, ?)
    `).run(first_name.trim(), last_name.trim(), patient_code.toUpperCase(), date_of_birth);

    if (priority_id) {
      db.prepare(`
        INSERT INTO TriageAssessment (patient_id, priority_id, doctor_id, room_id)
        VALUES (?, ?, ?, ?)
      `).run(info.lastInsertRowid, priority_id, doctor_id || null, room_id || null);
    }
    return info.lastInsertRowid;
  });

  const id = tx();
  res.status(201).json({ patient_id: id });
});

app.post('/api/admin/patients/:id/priority', (req, res) => {
  const id = Number(req.params.id);
  const { priority_id, doctor_id, room_id } = req.body || {};
  if (!priority_id) return res.status(400).json({ error: 'priority_id required' });

  const patient = db.prepare(`SELECT patient_id FROM Patient WHERE patient_id = ?`).get(id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  db.prepare(`
    INSERT INTO TriageAssessment (patient_id, priority_id, doctor_id, room_id)
    VALUES (?, ?, ?, ?)
  `).run(id, priority_id, doctor_id || null, room_id || null);

  res.json({ ok: true });
});

app.post('/api/admin/patients/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  if (!['WAITING','IN_TREATMENT','DISCHARGED'].includes(status)) {
    return res.status(400).json({ error: 'invalid status' });
  }
  const info = db.prepare(`UPDATE Patient SET status = ? WHERE patient_id = ?`).run(status, id);
  if (info.changes === 0) return res.status(404).json({ error: 'Patient not found' });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Triage app running at http://localhost:${PORT}`);
});