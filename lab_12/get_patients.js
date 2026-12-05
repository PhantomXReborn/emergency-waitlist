// get_patients.js
const express = require('express');
const { Pool } = require('pg');

const app = express();
const port = 3000;

// Configure connection to your local PostgreSQL
const pool = new Pool({
    host: "127.0.0.1",
    port: 5432,
    user: "postgres",
    password: "534y?3zyA4",
    database: "emergency_waitlist"
});

// GET /patients — list all patients
app.get('/patients', async (req, res) => {
    let client;
    try {
        client = await pool.connect();
        const result = await client.query(
            'SELECT * FROM patients ORDER BY patient_id'
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Database error:', err.stack);
        res.status(500).json({ error: 'Server error' });
    } finally {
        if (client) client.release();
    }
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});