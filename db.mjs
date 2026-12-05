import {migrate} from './modules/schema.mjs';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
export const permissions=['students.read','students.write','applications.write','tasks.read','tasks.write','messages.read','messages.write','finance.read','finance.write','finance.void','catalog.write','documents.review','appointments.manage'];
export const stages=['Enquiry','Counselling','University shortlisted','Documents under review','Application submitted','Offer received','Admission confirmed','Enrolled','On hold','Rejected','Withdrawn','Cancelled'];
export const token=()=>randomBytes(32).toString('base64url');
export const digest=v=>createHash('sha256').update(v).digest('hex');
export function hashPassword(p){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex')}
export function verifyPassword(p,h){if(!h)return false;const [s,k]=h.split(':');return timingSafeEqual(Buffer.from(k,'hex'),scryptSync(p,s,64))}
export function openDB(path=process.env.DB_PATH||'./data/iec.sqlite'){if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});const db=new DatabaseSync(path);db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS roles(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL,scope TEXT NOT NULL CHECK(scope IN('assigned','all')),permissions TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE COLLATE NOCASE NOT NULL,name TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('admin','employee','student','parent')),password TEXT,role_id INTEGER REFERENCES roles(id),active INTEGER NOT NULL DEFAULT 1,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE UNIQUE INDEX IF NOT EXISTS single_admin ON users(kind) WHERE kind='admin';
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS students(id INTEGER PRIMARY KEY,name TEXT NOT NULL,phone TEXT NOT NULL,email TEXT,course TEXT NOT NULL,intake TEXT NOT NULL DEFAULT '',destination TEXT NOT NULL DEFAULT '',stage TEXT NOT NULL DEFAULT 'Enquiry',source TEXT NOT NULL DEFAULT 'Manual',assigned_to INTEGER REFERENCES users(id),user_id INTEGER UNIQUE REFERENCES users(id),internal_note TEXT NOT NULL DEFAULT '',public_update TEXT NOT NULL DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS guardian_links(parent_id INTEGER REFERENCES users(id),student_id INTEGER REFERENCES students(id),active INTEGER DEFAULT 1,created_at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(parent_id,student_id));
CREATE TABLE IF NOT EXISTS invites(hash TEXT PRIMARY KEY,email TEXT NOT NULL,name TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('employee','student','parent')),role_id INTEGER REFERENCES roles(id),student_id INTEGER REFERENCES students(id),created_by INTEGER REFERENCES users(id),expires INTEGER NOT NULL,used INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,student_id INTEGER NOT NULL REFERENCES students(id),title TEXT NOT NULL,due TEXT NOT NULL,done INTEGER DEFAULT 0,created_by INTEGER REFERENCES users(id),created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS updates(id INTEGER PRIMARY KEY,student_id INTEGER REFERENCES students(id),stage TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,student_id INTEGER NOT NULL REFERENCES students(id),customer_id INTEGER NOT NULL REFERENCES users(id),sender_id INTEGER NOT NULL REFERENCES users(id),body TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor INTEGER REFERENCES users(id),action TEXT NOT NULL,object_id INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS service_charges(student_id INTEGER PRIMARY KEY REFERENCES students(id),gross_paise INTEGER NOT NULL CHECK(gross_paise>=0),discount_paise INTEGER NOT NULL CHECK(discount_paise>=0 AND discount_paise<=gross_paise),updated_by INTEGER REFERENCES users(id),updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS service_payments(id INTEGER PRIMARY KEY,student_id INTEGER NOT NULL REFERENCES students(id),amount_paise INTEGER NOT NULL CHECK(amount_paise>0),payer TEXT NOT NULL CHECK(payer IN('Student','Parent','Other')),method TEXT NOT NULL CHECK(method IN('Cash','UPI','Bank transfer','Card','Cheque','Other')),received_on TEXT NOT NULL,reference TEXT NOT NULL DEFAULT '',request_key TEXT NOT NULL UNIQUE,created_by INTEGER REFERENCES users(id),created_at TEXT DEFAULT CURRENT_TIMESTAMP,voided_at TEXT,void_reason TEXT,voided_by INTEGER REFERENCES users(id));
CREATE INDEX IF NOT EXISTS service_payments_student ON service_payments(student_id,id);
`);if(!db.prepare('PRAGMA table_info(guardian_links)').all().some(c=>c.name==='finance_access'))db.exec('ALTER TABLE guardian_links ADD COLUMN finance_access INTEGER NOT NULL DEFAULT 0 CHECK(finance_access IN(0,1))');migrate(db);return db}
export function audit(db,user,action,id=null){db.prepare('INSERT INTO audit(actor,action,object_id) VALUES(?,?,?)').run(user||null,action,id)}
