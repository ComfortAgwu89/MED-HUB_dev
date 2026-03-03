// backend/database.js
const Database = require('better-sqlite3');
const path = require('path');

// Create or open database file
const dbPath = path.join(__dirname, 'db', 'medhub.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

console.log('Database file location:', dbPath);

function initializeDatabase() {
  console.log('Initializing database tables...');
  
  try {
    // Table 1: Users
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('student', 'lecturer')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Users table ready');

    // Table 2: Announcements
    db.exec(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        subject TEXT NOT NULL CHECK(subject IN ('ANATOMY', 'PHYSIOLOGY', 'BIOCHEMISTRY')),
        lecturer_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (lecturer_id) REFERENCES users(id)
      )
    `);
    console.log('Announcements table ready');

    // Table 3: Tasks (Final Schema)
    db.exec(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        announcement_id INTEGER NOT NULL,
        task_title TEXT NOT NULL,
        task_type TEXT NOT NULL CHECK(task_type IN ('LECTURE', 'INCOURSE', 'ASSIGNMENT', 'PRACTICAL', 'READING', 'INFORMATION', 'OTHER')),
        time_intent TEXT NOT NULL CHECK(time_intent IN ('START_TIME', 'DEADLINE', 'OVERDUE', 'NO_TIME')),
        start_time DATETIME,
        deadline DATETIME,
        subject TEXT NOT NULL CHECK(subject IN ('ANATOMY', 'PHYSIOLOGY', 'BIOCHEMISTRY')),
        urgency INTEGER CHECK(urgency IN (1, 2, 3)),
        is_overdue BOOLEAN DEFAULT 0,
        confidence_score REAL NOT NULL,
        confidence_flag BOOLEAN DEFAULT 0,
        raw_text TEXT NOT NULL,
        is_completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE
      )
    `);
    console.log('Tasks table ready');

    console.log('Database initialized successfully\n');
    
  } catch (error) {
    console.error('Error creating tables:', error.message);
  }
}

initializeDatabase();

module.exports = db;