import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

export const token = () => randomBytes(32).toString('hex')
export const digest = (value) => createHash('sha256').update(value).digest('hex')
const derive = (password, salt) =>
  promisify(scrypt)(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 ** 2 })
export async function hash(password) {
  const salt = token()
  return salt + ':' + (await derive(password, salt)).toString('hex')
}
export async function matches(password, encoded) {
  const [salt, value] = encoded.split(':')
  return timingSafeEqual(await derive(password, salt), Buffer.from(value, 'hex'))
}
export function database(path) {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS companies(
      id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, trial_end INTEGER NOT NULL,
      customer TEXT UNIQUE, subscription TEXT UNIQUE, status TEXT DEFAULT 'trial', plan TEXT, seats INTEGER,
      xero_id TEXT UNIQUE, xero_name TEXT, credentials TEXT, synced INTEGER);
    CREATE TABLE IF NOT EXISTS people(
      id TEXT PRIMARY KEY, org TEXT NOT NULL REFERENCES companies, name TEXT NOT NULL, email TEXT,
      job TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'Employee', password TEXT, external TEXT,
      UNIQUE(org,email), UNIQUE(org,external), UNIQUE(org,id));
    CREATE TABLE IF NOT EXISTS sessions(
      hash TEXT PRIMARY KEY, person TEXT REFERENCES people, expires INTEGER, oauth TEXT, deadline INTEGER);
    CREATE TABLE IF NOT EXISTS invites(
      hash TEXT PRIMARY KEY, person TEXT UNIQUE REFERENCES people, expires INTEGER);
    CREATE TABLE IF NOT EXISTS requests(
      id TEXT PRIMARY KEY, org TEXT NOT NULL, person TEXT NOT NULL, start TEXT, end TEXT,
      kind TEXT, status TEXT DEFAULT 'Pending', FOREIGN KEY(org,person) REFERENCES people(org,id));
    CREATE TABLE IF NOT EXISTS audit(
      id INTEGER PRIMARY KEY, org TEXT REFERENCES companies, actor TEXT, action TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY);
  `)
  return {
    close: () => db.close(),
    run: (sql, ...args) => db.prepare(sql).run(...args),
    one: (sql, ...args) => db.prepare(sql).get(...args),
    all: (sql, ...args) => db.prepare(sql).all(...args),
    transaction(fn) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const value = fn()
        db.exec('COMMIT')
        return value
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    },
    log(org, actor, action) {
      db.prepare('INSERT INTO audit(org,actor,action,at) VALUES (?,?,?,?)').run(
        org,
        actor,
        action,
        Date.now(),
      )
    },
  }
}
export function check(valid, message = 'Invalid input', status = 400) {
  if (!valid) throw Object.assign(new Error(message), { publicStatus: status })
}
