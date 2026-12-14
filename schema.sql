PRAGMA foreign_keys = ON;

-- Matches ERD: Priority
CREATE TABLE IF NOT EXISTS Priority (
  priority_id         INTEGER PRIMARY KEY AUTOINCREMENT,
  level               VARCHAR(10) NOT NULL UNIQUE,   -- "1".."5" (ERD uses VARCHAR)
  label               VARCHAR(50) NOT NULL,
  target_wait_minutes INT NOT NULL CHECK (target_wait_minutes >= 0),
  description         TEXT
);

-- Matches ERD: Patient (+ two assignment-required fields appended)
CREATE TABLE IF NOT EXISTS Patient (
  patient_id    INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name    VARCHAR(50) NOT NULL,
  last_name     VARCHAR(50) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender        VARCHAR(20),
  phone         VARCHAR(20),
  address       VARCHAR(255),
  arrival_time  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Assignment additions (documented in README):
  patient_code  CHAR(3) NOT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'WAITING'
                CHECK (status IN ('WAITING','IN_TREATMENT','DISCHARGED')),
  UNIQUE (first_name, last_name, patient_code)
);

-- Matches ERD: Doctor
CREATE TABLE IF NOT EXISTS Doctor (
  doctor_id      INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name     VARCHAR(50) NOT NULL,
  last_name      VARCHAR(50) NOT NULL,
  specialty      VARCHAR(100) NOT NULL,
  license_number VARCHAR(50) NOT NULL UNIQUE,
  phone          VARCHAR(20)
);

-- Matches ERD: Room
CREATE TABLE IF NOT EXISTS Room (
  room_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  room_number VARCHAR(10) NOT NULL UNIQUE,
  room_type   VARCHAR(50) NOT NULL,
  floor       INT NOT NULL,
  is_occupied BOOLEAN NOT NULL DEFAULT 0
);

-- Matches ERD: TriageAssessment (associative entity)
CREATE TABLE IF NOT EXISTS TriageAssessment (
  assessment_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id        INT NOT NULL REFERENCES Patient(patient_id),
  priority_id       INT NOT NULL REFERENCES Priority(priority_id),
  doctor_id         INT NOT NULL REFERENCES Doctor(doctor_id),
  room_id           INT REFERENCES Room(room_id),
  assessed_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  temperature_c     DECIMAL(4,1),
  heart_rate        INT,
  blood_pressure    VARCHAR(15),
  oxygen_saturation INT,
  notes             TEXT
);
CREATE INDEX IF NOT EXISTS idx_assess_patient ON TriageAssessment(patient_id);
CREATE INDEX IF NOT EXISTS idx_assess_priority ON TriageAssessment(priority_id);
CREATE INDEX IF NOT EXISTS idx_assess_time ON TriageAssessment(assessed_at);

-- Matches ERD: Treatment (links via assessment_id)
CREATE TABLE IF NOT EXISTS Treatment (
  treatment_id  INTEGER PRIMARY KEY AUTOINCREMENT,
  assessment_id INT NOT NULL REFERENCES TriageAssessment(assessment_id),
  name          VARCHAR(100) NOT NULL,
  description   TEXT,
  start_time    DATETIME NOT NULL,
  end_time      DATETIME,
  cost          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  CHECK (end_time IS NULL OR end_time >= start_time)
);
CREATE INDEX IF NOT EXISTS idx_treat_assessment ON Treatment(assessment_id);

-- Matches ERD: Prescription (links via assessment_id)
CREATE TABLE IF NOT EXISTS Prescription (
  prescription_id INTEGER PRIMARY KEY AUTOINCREMENT,
  assessment_id   INT NOT NULL REFERENCES TriageAssessment(assessment_id),
  medication_name VARCHAR(100) NOT NULL,
  dosage          VARCHAR(50) NOT NULL,
  frequency       VARCHAR(50) NOT NULL,
  duration_day    INT NOT NULL CHECK (duration_day > 0),  -- note ERD spelling
  refills         INT NOT NULL DEFAULT 0 CHECK (refills >= 0),
  prescribed_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_rx_assessment ON Prescription(assessment_id);