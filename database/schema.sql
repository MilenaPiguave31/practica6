-- ============================================================
--  Grand Azure PMS – Database Schema
--  Engine: MySQL 8.x
--  Charset: utf8mb4 / Collation: utf8mb4_unicode_ci
-- ============================================================

CREATE DATABASE IF NOT EXISTS grand_azure_pms
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE grand_azure_pms;

-- ------------------------------------------------------------
-- TABLE: roles
-- Stores the five system roles that control access levels.
-- ------------------------------------------------------------
CREATE TABLE roles (
  id   INT          AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(20)  NOT NULL
);

INSERT INTO roles (name) VALUES
  ('Administrator'),
  ('Hotel Manager'),
  ('Receptionist'),
  ('Customer'),
  ('Supplier');

-- ------------------------------------------------------------
-- TABLE: users
-- All system principals. role_id FK enforces valid role.
-- password stores a bcrypt hash (never plain-text).
-- ------------------------------------------------------------
CREATE TABLE users (
  id       INT          AUTO_INCREMENT PRIMARY KEY,
  name     VARCHAR(50)  NOT NULL,
  email    VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(100) NOT NULL,          -- bcrypt hash
  role_id  INT          NOT NULL,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- ------------------------------------------------------------
-- TABLE: rooms
-- Physical hotel rooms with pricing and availability flag.
-- room_type: 'Single' | 'Double' | 'Suite' | 'Penthouse'
-- ------------------------------------------------------------
CREATE TABLE rooms (
  id           INT             AUTO_INCREMENT PRIMARY KEY,
  room_number  INT             NOT NULL,
  room_type    VARCHAR(20)     NOT NULL,
  room_price   DECIMAL(10, 2)  NOT NULL,
  is_available BOOLEAN         NOT NULL DEFAULT TRUE
);

-- ------------------------------------------------------------
-- TABLE: bookings
-- Links a customer (user_id) to a room for a date range.
-- booking_date = date the reservation was created.
-- check_in / check_out = actual stay dates.
-- ------------------------------------------------------------
CREATE TABLE bookings (
  id             INT  AUTO_INCREMENT PRIMARY KEY,
  user_id        INT  NOT NULL,
  room_id        INT  NOT NULL,
  booking_date   DATE NOT NULL,
  check_in_date  DATE NOT NULL,
  check_out_date DATE NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (room_id) REFERENCES rooms(id)
);

-- ------------------------------------------------------------
-- TABLE: supplies
-- Inventory items linked to a Supplier user.
-- supplier_id references users WHERE role_id = 5 (Supplier).
-- ------------------------------------------------------------
CREATE TABLE supplies (
  id          INT         AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,
  quantity    INT         NOT NULL,
  supplier_id INT         NOT NULL,
  FOREIGN KEY (supplier_id) REFERENCES users(id)
);

-- ============================================================
-- SEED DATA – Development / Demo
-- ============================================================

-- Demo users (passwords are bcrypt hashes of 'password123')
INSERT INTO users (name, email, password, role_id) VALUES
  ('Admin Root',      'admin@grandazure.com',     '$2b$10$examplehashADMIN123456789012345678901234567', 1),
  ('María Fernández', 'manager@grandazure.com',   '$2b$10$examplehashMANAGER12345678901234567890123', 2),
  ('Carlos López',    'receptionist@grandazure.com','$2b$10$examplehashRECEPT1234567890123456789012', 3),
  ('Ana Gutiérrez',   'customer@example.com',      '$2b$10$examplehashCUSTOME12345678901234567890', 4),
  ('Distribuidora XYZ','supplier@xyz.com',          '$2b$10$examplehashSUPPLIE12345678901234567890', 5);

-- Demo rooms
INSERT INTO rooms (room_number, room_type, room_price, is_available) VALUES
  (101, 'Single',    89.00,  TRUE),
  (102, 'Double',   139.00,  TRUE),
  (201, 'Suite',    249.00,  FALSE),
  (202, 'Double',   139.00,  TRUE),
  (301, 'Penthouse',450.00,  TRUE);

-- Demo bookings
INSERT INTO bookings (user_id, room_id, booking_date, check_in_date, check_out_date) VALUES
  (4, 2, '2025-06-01', '2025-06-10', '2025-06-15'),
  (4, 1, '2025-07-20', '2025-08-01', '2025-08-05');

-- Demo supplies
INSERT INTO supplies (name, quantity, supplier_id) VALUES
  ('Toallas de baño',   200, 5),
  ('Jabón de tocador',  500, 5),
  ('Sábanas King',       80, 5);
