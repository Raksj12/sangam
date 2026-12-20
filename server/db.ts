import Database from 'better-sqlite3'

export function openDatabase(fileName: string) {
  const database = new Database(fileName)
  database.pragma('foreign_keys = ON')
  database.pragma('journal_mode = WAL')
  database.pragma('busy_timeout = 5000')
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      adult_confirmed INTEGER NOT NULL CHECK (adult_confirmed = 1),
      email_verified_at TEXT,
      onboarding_complete INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_complete IN (0, 1)),
      last_login_at TEXT,
      age_verification_status TEXT NOT NULL DEFAULT 'not_started' CHECK (
        age_verification_status IN ('not_started', 'pending', 'verified', 'failed')
      ),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      age INTEGER CHECK (age IS NULL OR age BETWEEN 18 AND 100),
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      education TEXT NOT NULL DEFAULT '',
      profession TEXT NOT NULL DEFAULT '',
      languages TEXT NOT NULL DEFAULT '',
      interests TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility = 'private'),
      discoverable INTEGER NOT NULL DEFAULT 0 CHECK (discoverable IN (0, 1)),
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS partner_preferences (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      age_min INTEGER NOT NULL DEFAULT 18 CHECK (age_min BETWEEN 18 AND 100),
      age_max INTEGER NOT NULL DEFAULT 100 CHECK (age_max BETWEEN 18 AND 100),
      locations TEXT NOT NULL DEFAULT '',
      education TEXT NOT NULL DEFAULT '',
      lifestyle TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      CHECK (age_min <= age_max)
    );

    CREATE TABLE IF NOT EXISTS member_blocks (
      blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (blocker_id, blocked_id),
      CHECK (blocker_id != blocked_id)
    );

    CREATE TABLE IF NOT EXISTS member_reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reported_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      reported_name TEXT NOT NULL,
      reason TEXT NOT NULL CHECK (
        reason IN ('harassment', 'scam', 'inappropriate', 'fake_profile', 'other')
      ),
      details TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'reviewed', 'action_taken', 'dismissed')
      ),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS moderation_actions (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL REFERENCES member_reports(id) ON DELETE CASCADE,
      moderator_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      previous_status TEXT NOT NULL,
      new_status TEXT NOT NULL CHECK (
        new_status IN ('reviewed', 'action_taken', 'dismissed')
      ),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS member_prompt_answers (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL,
      answer TEXT NOT NULL,
      share_with_discovery INTEGER NOT NULL DEFAULT 0 CHECK (share_with_discovery IN (0, 1)),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, question_id)
    );

    CREATE TABLE IF NOT EXISTS member_activity (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL CHECK (
        event_type IN (
          'account_created',
          'sign_in',
          'profile_updated',
          'onboarding_completed',
          'discovery_enabled',
          'discovery_disabled'
        )
      ),
      created_at TEXT NOT NULL
    );

    INSERT OR IGNORE INTO partner_preferences (user_id, updated_at)
    SELECT id, created_at FROM users;

    CREATE INDEX IF NOT EXISTS sessions_expiration_idx ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS member_blocks_blocked_idx ON member_blocks(blocked_id);
    CREATE INDEX IF NOT EXISTS member_reports_status_idx ON member_reports(status, created_at);
    CREATE INDEX IF NOT EXISTS moderation_actions_report_idx
    ON moderation_actions(report_id, created_at);
    CREATE INDEX IF NOT EXISTS member_activity_user_idx
    ON member_activity(user_id, created_at DESC);
  `)

  const userColumns = database
    .prepare('PRAGMA table_info(users)')
    .all() as Array<{ name: string }>
  if (!userColumns.some((column) => column.name === 'onboarding_complete')) {
    database.exec(`
      ALTER TABLE users
      ADD COLUMN onboarding_complete INTEGER NOT NULL DEFAULT 1
      CHECK (onboarding_complete IN (0, 1))
    `)
  }
  if (!userColumns.some((column) => column.name === 'last_login_at')) {
    database.exec('ALTER TABLE users ADD COLUMN last_login_at TEXT')
  }
  if (!userColumns.some((column) => column.name === 'age_verification_status')) {
    database.exec(`
      ALTER TABLE users
      ADD COLUMN age_verification_status TEXT NOT NULL DEFAULT 'not_started'
      CHECK (age_verification_status IN ('not_started', 'pending', 'verified', 'failed'))
    `)
  }

  const profileColumns = database
    .prepare('PRAGMA table_info(profiles)')
    .all() as Array<{ name: string }>
  if (!profileColumns.some((column) => column.name === 'age')) {
    database.exec(`
      ALTER TABLE profiles
      ADD COLUMN age INTEGER CHECK (age IS NULL OR age BETWEEN 18 AND 100)
    `)
  }
  if (!profileColumns.some((column) => column.name === 'discoverable')) {
    database.exec(`
      ALTER TABLE profiles
      ADD COLUMN discoverable INTEGER NOT NULL DEFAULT 0 CHECK (discoverable IN (0, 1))
    `)
  }
  database.exec(`
    CREATE INDEX IF NOT EXISTS profiles_discovery_idx
    ON profiles(discoverable, updated_at DESC)
  `)

  return database
}
