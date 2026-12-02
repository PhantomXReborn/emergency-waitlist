PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS Priority (
    priority_id INTEGER PRIMARY KEY AUTOINCREMENT,
    level TINYINT NOT NULL UNIQUE CHECK (level BETWEEN 1 AND 5),
    label VARCHAR(50) NOT NULL,
    target_wait_minutes INT NOT NULL CHECK (target_wait_minutes >= 0),
    description TEXT
);

CREATE TABLE IF NOT EXISTS Patient (
    patient_id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    patient_code CHAR(3) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(10) CHECK (gender IN ('Male', 'Female', 'Other')),
    phone VARCHAR(15),
    address VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'WAITING' CHECK (status IN ('WAITING', 'IN_TREATMENT', 'DISCHARGED')),
    arrival_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (first_name, last_name, patient_code)
);

CREATE TABLE IF NOT EXISTS Room (
    room_id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_number VARCHAR(10) NOT NULL UNIQUE,
    room_type VARCHAR(50) NOT NULL,
    floor INT NOT NULL,
    is_occupied BOOLEAN NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Doctor (
    doctor_id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    specialty VARCHAR(100),
    license_number VARCHAR(50) UNIQUE,
    phone VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS TriageAssessment (
    assessment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL,
    priority_id INTEGER NOT NULL,
    doctor_id INTEGER REFERENCES Doctor(doctor_id),
    room_id INTEGER REFERENCES Room(room_id),
    assessed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    temperature DECIMAL(4, 1),
    heart_rate INT,
    blood_pressure VARCHAR(15),
    oxygen_saturation INT,
    notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_assess_patient ON TriageAssessment(patient_id);
CREATE INDEX IF NOT EXISTS idx_assess_priority ON TriageAssessment(priority_id);
CREATE INDEX IF NOT EXISTS idx_assess_time ON TriageAssessment(assessed_at);

CREATE TABLE IF NOT EXISTS Treatment (
    treatment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL REFERENCES Patient(patient_id),
    doctor_id INTEGER NOT NULL REFERENCES Doctor(doctor_id),
    assessment_id INTEGER NOT NULL REFERENCES TriageAssessment(assessment_id),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    CHECK (end_time IS NULL OR end_time >= start_time)
);
CREATE INDEX IF NOT EXISTS idx_treat_patient ON Treatment(patient_id);

CREATE TABLE IF NOT EXISTS Prescription (
    prescription_id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id INTEGER NOT NULL REFERENCES Patient(patient_id),
    doctor_id INTEGER NOT NULL REFERENCES Doctor(doctor_id),
    medication_name VARCHAR(100) NOT NULL,
    dosage VARCHAR(50) NOT NULL,
    frequency VARCHAR(50) NOT NULL,
    duration_days INT NOT NULL CHECK (duration_days > 0),
    refills INT NOT NULL DEFAULT 0 CHECK (refills >= 0),
    prescribed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
