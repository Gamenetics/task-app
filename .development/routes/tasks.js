const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../views/tasks.html'));
});

router.post('/get_list', async (req, res) => {
    const account_id = req.session.userId 
    console.log("recieved get tasks for")
    getTasksByAccountId(account_id, (err, tasks) => {
        if (err) {
            console.error('Could not retrieve tasks:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        } else {
            console.log(tasks)
            return res.json({ data: tasks });
        }
    });
});

router.post('/create_expresstask', async (req, res) => {
    const account_id = req.session.userId 
    console.log("recieved create task")
    createTask("test",account_id,(err, result) => {
        if (err) {
            console.error('Could not create task:', err);
            res.sendStatus(401);
        } else {
            console.log('Task created with ID:', result.id);
            res.sendStatus(200);
        }
    })
});

router.delete('/delete_task/:id', (req, res) => {
    const taskId = req.params.id;

    db.run(`DELETE FROM tasks WHERE id = ?`, [taskId], function(err) {
        if (err) {
            console.error('Error deleting task:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.status(204).send(); // No content response
    });
});

router.put('/update_task/:id', (req, res) => {
    const taskId = req.params.id;
    const { name } = req.body; // Get the new name from the request body

    db.run(`UPDATE tasks SET name = ? WHERE id = ?`, [name, taskId], function(err) {
        if (err) {
            console.error('Error updating task:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Task not found' });
        }
        res.status(204).send(); // No content response
    });
});

module.exports = router;