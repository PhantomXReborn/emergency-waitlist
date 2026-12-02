const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, 'triage.db');

function open() {
    const db = new Database(DB_PATH);
    db.pragma('foreign_keys = ON');
    return db;
}

function init() {
    const db = open();
    db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
    db.exec(fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8'));
    return db;
}

// CLI node db.js seed
if (require.main === module) {
    init();
    console.log('Database initialized and seeded at.', DB_PATH);
}

module.exports = { open, init };