# Hospital Triage Database — Schema Design

## Team

Creator: Reece Hannah

## Overview

This database models a hospital triage system: patients arrive, are assessed and
assigned a triage priority, are seen by a doctor in a room, and may receive
treatments and prescriptions. The schema tracks staff, rooms, and the full
patient encounter lifecycle.

## Entity-Relationship Diagram

![Database Schema](schema.png)

---

## 1. Entities Description

| Entity | Description | Data Stored |
|---|---|---|
| **Patient** | A person receiving care at the hospital. | Identity, demographics, contact info, arrival time. |
| **Priority** | A triage acuity level (e.g., 1 = Critical … 5 = Non-urgent) that determines order of care. | Priority level, label, target wait time, description. |
| **Room** | A physical room where patients are assessed or treated. | Room number, type, floor, occupancy status. |
| **Doctor** | A physician who assesses and treats patients. | Name, specialty, license number, contact. |
| **TriageAssessment** | An assessment event linking a patient to a priority, performed by a doctor/nurse at a point in time. | Timestamp, vital signs, assigned priority, notes. |
| **Treatment** | A medical procedure or intervention performed on a patient during an encounter. | Treatment name, description, start/end time, cost. |
| **Prescription** | A medication ordered for a patient by a doctor. | Medication name, dosage, frequency, duration, refills. |

> Note: `TriageAssessment` is modeled as an entity (not just a relationship) because it
> carries its own attributes (vitals, timestamp, notes) — this is the associative
> entity resolving the many-to-many relationship between Patient and Priority.

---

## 2. Attributes Specification

### Patient
| Attribute | Type | Constraints |
|---|---|---|
| patient_id | INT | **PRIMARY KEY**, AUTO_INCREMENT |
| first_name | VARCHAR(50) | NOT NULL |
| last_name | VARCHAR(50) | NOT NULL |
| date_of_birth | DATE | NOT NULL |
| gender | VARCHAR(20) | NULL |
| phone | VARCHAR(20) | NULL |
| address | VARCHAR(255) | NULL |
| arrival_time | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

### Priority
| Attribute | Type | Constraints |
|---|---|---|
| priority_id | INT | **PRIMARY KEY**, AUTO_INCREMENT |
| level | TINYINT | NOT NULL, UNIQUE, CHECK (level BETWEEN 1 AND 5) |
| label | VARCHAR(50) | NOT NULL (e.g., "Critical", "Emergent", "Urgent", "Less Urgent", "Non-Urgent") |
| target_wait_minutes | INT | NOT NULL, CHECK (target_wait_minutes >= 0) |
| description | TEXT | NULL |

### Room
| Attribute | Type | Constraints |
|---|---|---|
| room_id | INT | **PRIMARY KEY**, AUTO_INCREMENT |
| room_number | VARCHAR(10) | NOT NULL, UNIQUE |
| room_type | VARCHAR(50) | NOT NULL (e.g., Triage, Exam, Operating, ICU) |
| floor | INT | NOT NULL |
| is_occupied | BOOLEAN | NOT NULL, DEFAULT FALSE |

### Doctor
| Attribute | Type | Constraints |
|---|---|---|
| doctor_id | INT | **PRIMARY KEY**, AUTO_INCREMENT |
| first_name | VARCHAR(50) | NOT NULL |
| last_name | VARCHAR(50) | NOT NULL |
| specialty | VARCHAR(100) | NOT NULL |
| license_number | VARCHAR(50) | NOT NULL, UNIQUE |
| phone | VARCHAR(20) | NULL |

### TriageAssessment
| Attribute | Type | Constraints |
|---|---|---|
| assessment_id | INT | **PRIMARY KEY**, AUTO_INCREMENT |
| patient_id | INT | **FOREIGN KEY** → Patient(patient_id), NOT NULL |
| priority_id | INT | **FOREIGN KEY** → Priority(priority_id), NOT NULL |
| doctor_id | INT | **FOREIGN KEY** → Doctor(doctor_id), NOT NULL |
| room_id | INT | **FOREIGN KEY** → Room(room_id), NULL |
| assessed_at | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| temperature_c | DECIMAL(4,1) | NULL |
| heart_rate | INT | NULL |
| blood_pressure | VARCHAR(15) | NULL |
| oxygen_saturation | INT | NULL |
| notes | TEXT | NULL |

### Treatment
| Attribute | Type | Constraints |
|---|---|---|
| treatment_id | INT | **PRIMARY KEY**, AUTO_INCREMENT |
| patient_id | INT | **FOREIGN KEY** → Patient(patient_id), NOT NULL |
| doctor_id | INT | **FOREIGN KEY** → Doctor(doctor_id), NOT NULL |
| assessment_id | INT | **FOREIGN KEY** → TriageAssessment(assessment_id), NULL |
| name | VARCHAR(100) | NOT NULL |
| description | TEXT | NULL |
| start_time | DATETIME | NOT NULL |
| end_time | DATETIME | NULL, CHECK (end_time IS NULL OR end_time >= start_time) |
| cost | DECIMAL(10,2) | NOT NULL, DEFAULT 0.00 |

### Prescription
| Attribute | Type | Constraints |
|---|---|---|
| prescription_id | INT | **PRIMARY KEY**, AUTO_INCREMENT |
| patient_id | INT | **FOREIGN KEY** → Patient(patient_id), NOT NULL |
| doctor_id | INT | **FOREIGN KEY** → Doctor(doctor_id), NOT NULL |
| medication_name | VARCHAR(100) | NOT NULL |
| dosage | VARCHAR(50) | NOT NULL |
| frequency | VARCHAR(50) | NOT NULL |
| duration_days | INT | NOT NULL, CHECK (duration_days > 0) |
| refills | INT | NOT NULL, DEFAULT 0, CHECK (refills >= 0) |
| prescribed_at | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

---

## 3. Relationships

| Relationship | Cardinality | Description |
|---|---|---|
| Patient → TriageAssessment | 1 : N | A patient may have many assessments over time; each assessment belongs to one patient. |
| Priority → TriageAssessment | 1 : N | One priority level can appear in many assessments; each assessment has exactly one priority. |
| Doctor → TriageAssessment | 1 : N | A doctor performs many assessments; each assessment is performed by one doctor. |
| Room → TriageAssessment | 1 : N (optional) | An assessment may occur in a room; a room hosts many assessments. |
| Patient → Treatment | 1 : N | A patient may receive many treatments. |
| Doctor → Treatment | 1 : N | A doctor performs many treatments; each treatment has one responsible doctor. |
| TriageAssessment → Treatment | 1 : N (optional) | A treatment may be linked to the assessment that justified it. |
| Patient → Prescription | 1 : N | A patient may receive many prescriptions. |
| Doctor → Prescription | 1 : N | A doctor writes many prescriptions; each prescription is written by one doctor. |

**Overall:** Patient is the central entity; Priority, Room, and Doctor attach to
the patient encounter via TriageAssessment, and outcomes (Treatment, Prescription)
hang off Patient and Doctor.
