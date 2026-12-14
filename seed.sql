INSERT OR IGNORE INTO Priority (level, label, target_wait_minutes, description) VALUES
  ('1', 'Critical',    0,   'Immediate life-saving intervention'),
  ('2', 'Emergent',    10,  'High risk, needs rapid care'),
  ('3', 'Urgent',      30,  'Stable but serious'),
  ('4', 'Less Urgent', 60,  'Minor injury/illness'),
  ('5', 'Non-Urgent',  120, 'Can safely wait');

INSERT OR IGNORE INTO Room (room_number, room_type, floor, is_occupied) VALUES
  ('T1',   'Triage', 1, 0),
  ('E1',   'Exam',   1, 0),
  ('E2',   'Exam',   2, 0),
  ('ICU1', 'ICU',    3, 0);

INSERT OR IGNORE INTO Doctor (first_name, last_name, specialty, license_number, phone) VALUES
  ('Ada', 'Nguyen', 'Emergency Medicine', 'LIC-1001', '555-0101'),
  ('Sam', 'Okafor', 'Emergency Medicine', 'LIC-1002', '555-0102');