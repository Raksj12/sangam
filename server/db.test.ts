import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import Database from 'better-sqlite3'
import { openDatabase } from './db.ts'

test('existing profiles migrate to private-by-default discovery', () => {
  const directory = mkdtempSync(join(tmpdir(), 'sangam-db-migration-'))
  const fileName = join(directory, 'sangam.sqlite')
  const legacyDatabase = new Database(fileName)
  legacyDatabase.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      adult_confirmed INTEGER NOT NULL CHECK (adult_confirmed = 1),
      email_verified_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      education TEXT NOT NULL DEFAULT '',
      profession TEXT NOT NULL DEFAULT '',
      languages TEXT NOT NULL DEFAULT '',
      interests TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility = 'private'),
      updated_at TEXT NOT NULL
    );
    INSERT INTO users
      (id, email, display_name, password_salt, password_hash, adult_confirmed, created_at)
    VALUES ('legacy-user', 'legacy@example.com', 'Legacy Member', 'salt', 'hash', 1, '2026-01-01');
    INSERT INTO profiles (user_id, city, updated_at)
    VALUES ('legacy-user', 'Seattle', '2026-01-01');
  `)
  legacyDatabase.close()

  const database = openDatabase(fileName)
  try {
    const profile = database
      .prepare('SELECT city, discoverable FROM profiles WHERE user_id = ?')
      .get('legacy-user') as { city: string; discoverable: number }
    assert.deepEqual(profile, { city: 'Seattle', discoverable: 0 })

    const account = database
      .prepare('SELECT onboarding_complete FROM users WHERE id = ?')
      .get('legacy-user') as { onboarding_complete: number }
    assert.equal(account.onboarding_complete, 1)

    const preferences = database
      .prepare('SELECT age_min, age_max FROM partner_preferences WHERE user_id = ?')
      .get('legacy-user') as { age_min: number; age_max: number }
    assert.deepEqual(preferences, { age_min: 18, age_max: 100 })
  } finally {
    database.close()
    rmSync(directory, { recursive: true, force: true })
  }
})
