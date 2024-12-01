const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware');
const db = require('../db');
const { taskReadLimiter, taskWriteLimiter } = require('../middleware/rateLimiter');

/**
 * GET / - Retrieve all tasks for authenticated user
 * Rate limited for read operations
 */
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

/**
 * POST / - Create a new task for authenticated user
 * Rate limited for write operations
 */
router.post('/', isAuthenticated, taskWriteLimiter, async (req, res) => {
    const account_id = req.session.userId;
    createTask("Task Name", account_id, (err, result) => {//Callback function to create a task
        if (err) {
            console.error('Could not create task:', err);
            res.sendStatus(401);
        } else {
            res.sendStatus(200);
        }
    })
});

/**
 * DELETE /:id - Delete specific task
 * Requires task ID and user authentication
 */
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

/**
 * PUT / - Update task details
 * Allows partial updates using COALESCE
 */
router.put('/', isAuthenticated, taskWriteLimiter, (req, res) => {
    const { taskId, updates: { name, description, due_date, priority, status } } = req.body;
    const account_id = req.session.userId;
    //Update the task with the new values or original value if not provided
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

/**
 * PUT /name/:id - Update task name
 * Specific endpoint for name updates only
 */
router.put('/name/:id', isAuthenticated, (req, res) => {
    const taskId = req.params.id;
    const { name } = req.body; // Get the new name from the request body

    db.run(`UPDATE tasks SET name = ? WHERE id = ?`, [name, taskId], function (err) {
        if (err) {
            console.error('Error updating task:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.sendStatus(204);
    });
});

/**
 * Helper function to retrieve tasks by account ID
 * @param {number} accountId - User's account ID
 * @param {Function} callback - Callback function for results
 */
function getTasksByAccountId(accountId, callback) {
    db.all(`SELECT * FROM tasks WHERE account_id = ?`, [accountId], (err, rows) => {
        if (err) {
            return callback(err);
        }
        callback(null, rows);//Give task data to callback function
    });
}

/**
 * Helper function to create new task
 * @param {string} name - Task name
 * @param {number} account_id - User's account ID
 * @param {Function} callback - Callback function for result
 */
function createTask(name, account_id, callback) {
    db.run(`INSERT INTO tasks (name, account_id)
                 VALUES (?, ?)`, [name, account_id], function (err) {
        if (err) {
            console.error('Error creating task:', err);
            callback(err, null);
            return;
        }
        callback(null, { id: this.lastID }); // Return the ID of the newly created task to the callback function
    });
}

module.exports = router;