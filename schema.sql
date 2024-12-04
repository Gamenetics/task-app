-- Database schema

-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username UNIQUE NOT NULL,
    password TEXT NOT NULL,
    refreshToken TEXT,
    tokenExpiresAt INTEGER,
    securityQuestion TEXT,
    theme TEXT DEFAULT 'default',
    fontSize INTEGER DEFAULT 2
);
-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    priority INTEGER DEFAULT 0,
    due_date TEXT DEFAULT NULL,
    created_date TEXT DEFAULT CURRENT_TIMESTAMP,
    status INTEGER DEFAULT 0,
    account_id INTEGER NOT NULL,
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Initial admin user
INSERT OR IGNORE INTO accounts (username, password, securityQuestion) 
VALUES ('admin', 'N/A', 'SecurityAnswer:admin');