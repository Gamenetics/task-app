const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware');
const db = require('../db');
const { taskReadLimiter, taskWriteLimiter } = require('../middleware/rateLimiter');

router.get('/', isAuthenticated, taskReadLimiter, async (req, res) => {
    const account_id = req.session.userId
    getTasksByAccountId(account_id, (err, tasks) => {
        if (err) {
            console.error('Could not retrieve tasks:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        } else {
            return res.json({ data: tasks });
        }
    });
});

router.post('/', isAuthenticated, taskWriteLimiter, async (req, res) => {
    const account_id = req.session.userId;
    createTask("Task Name", account_id, (err, result) => {
        if (err) {
            console.error('Could not create task:', err);
            res.sendStatus(401);
        } else {
            res.sendStatus(200);
        }
    })
});

router.delete('/:id', isAuthenticated, taskWriteLimiter, (req, res) => {
    const taskId = req.params.id;
    const account_id = req.session.userId;

    db.run(`DELETE FROM tasks WHERE id = ? AND account_id = ?`, 
           [taskId, account_id], function (err) {
        if (err) {
            console.error('Error deleting task:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.status(204).send(); // No content response
    });
});

router.put('/', isAuthenticated, taskWriteLimiter, (req, res) => {
    const { taskId, updates: { name, description, due_date, priority, status } } = req.body;
    const account_id = req.session.userId;

    db.run(`UPDATE tasks SET 
            name = COALESCE(?, name), 
            description = COALESCE(?, description), 
            due_date = COALESCE(?, due_date), 
            priority = COALESCE(?, priority), 
            status = COALESCE(?, status) 
            WHERE id = ? AND account_id = ?`, 
            [name, description, due_date, priority, status, taskId, account_id], 
            function (err) {
        if (err) {
            console.error('Error updating task:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.status(204).send(); // No content response
    });
});

router.put('/name/:id', isAuthenticated, (req, res) => {
    const taskId = req.params.id;
    const { name } = req.body; // Get the new name from the request body

    db.run(`UPDATE tasks SET name = ? WHERE id = ?`, [name, taskId], function (err) {
        if (err) {
            console.error('Error updating task:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.status(204).send(); // No content response
    });
});

function getTasksByAccountId(accountId, callback) {
    db.all(`SELECT * FROM tasks WHERE account_id = ?`, [accountId], (err, rows) => {
        if (err) {
            return callback(err);
        }
        callback(null, rows);
    });
}

function createTask(name, account_id, callback) {
    const sql = `INSERT INTO tasks (name, account_id)
                 VALUES (?, ?)`;

    db.run(sql, [name, account_id], function (err) {
        if (err) {
            console.error('Error creating task:', err);
            callback(err, null);
            return;
        }
        callback(null, { id: this.lastID }); // Return the ID of the newly created task
    });
}

module.exports = router;