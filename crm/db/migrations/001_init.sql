CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('manager','teacher','student','parent')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE groups (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  teacher_id INT REFERENCES users(id) ON DELETE SET NULL,
  price_per_lesson NUMERIC(14,2) NOT NULL CHECK (price_per_lesson >= 0),
  schedule TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- user_id: kelajakda o'quvchi profili (ilova) uchun
CREATE TABLE students (
  id SERIAL PRIMARY KEY,
  user_id INT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  parent_phone TEXT NOT NULL DEFAULT '',
  group_id INT REFERENCES groups(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ota-ona akkaunti bir nechta farzandga bog'lanadi
CREATE TABLE parent_students (
  parent_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_id, student_id)
);

CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL DEFAULT 'naqd' CHECK (method IN ('naqd','karta','click','payme')),
  note TEXT NOT NULL DEFAULT '',
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  voided_at TIMESTAMPTZ,
  voided_by INT REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE attendance (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  group_id INT NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
  lesson_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present','absent')),
  marked_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, group_id, lesson_date)
);

-- Pul daftari (ledger): balans = shu jadvaldagi amount yig'indisi.
-- payment: +, lesson_charge: -, payment_void: - (bekor qilingan to'lov)
CREATE TABLE transactions (
  id BIGSERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK (kind IN ('payment','lesson_charge','payment_void')),
  amount NUMERIC(14,2) NOT NULL,
  payment_id INT REFERENCES payments(id),
  attendance_id INT REFERENCES attendance(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_tx_charge ON transactions(attendance_id) WHERE kind = 'lesson_charge';
CREATE UNIQUE INDEX uq_tx_payment ON transactions(payment_id, kind) WHERE payment_id IS NOT NULL;
CREATE INDEX idx_tx_student ON transactions(student_id);

CREATE VIEW student_balance AS
  SELECT s.id AS student_id, COALESCE(SUM(t.amount), 0) AS balance
  FROM students s LEFT JOIN transactions t ON t.student_id = s.id GROUP BY s.id;

CREATE TABLE refresh_tokens (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_att_group_date ON attendance(group_id, lesson_date);
CREATE INDEX idx_att_student ON attendance(student_id);
CREATE INDEX idx_pay_student ON payments(student_id);
CREATE INDEX idx_students_group ON students(group_id);
