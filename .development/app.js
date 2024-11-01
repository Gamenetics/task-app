const express = require('express');
const path = require('path');
const session = require('express-session');
const readline = require('readline');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken')
const db = require('./db');
const { isAuthenticated, createUser, verifyPassword } = require('./accounts/index');
const app = express();
const PORT = 3000;

const secretKey = 'yourSuperSecretKey123!'; // Replace with a strong secret

app.use(bodyParser.json());
app.use(session({
    secret: secretKey,
    resave: false,
    saveUninitialized: false,//Don't need to save their session unless they logged in
    cookie: { secure: false } // Set to true if using HTTPS
}));
app.use(express.static(path.join(__dirname, '../public')));
app.use(bodyParser.urlencoded({ extended: false }));


app.get('/dashboard', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../views/dashboard.html'));
});

app.get('/tasks', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../views/tasks.html'));
});
/**app.use((req, res, next) => {
    console.log(`Request URL: ${req.url}`);
    next();

    app.get('/api/:filename', (req, res) => {
    const filename = req.params.filename; // Get the filename from the URL
    const filePath = path.join(__dirname, 'views', `${filename}.html`); // Construct the full path

    res.sendFile(filePath, (err) => {
        if (err) {
            res.status(err.status).send('File not found');
        }
    });
});
}); */

app.get('/api/settingsOverlay', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../views','templates', 'settingsOverlay.html'));
});
app.get('/api/topNavOverlay', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../views','templates', 'topNavOverlay.html'));
});
app.get('/api/verifyToken', isAuthenticated, (req, res) => {
    res.send({ data: "Error creating user" });
});

app.get('/login', (req, res) => {
    req.session.isAuthenticated ? res.redirect('/dashboard') : res.sendFile(path.join(__dirname, '../views/login.html'));
    db.all(`SELECT name FROM sqlite_master WHERE type='table';`, [], (err, tables) => {
        if (err) return console.error('Error fetching tables:', err.message);
    });
});
app.get('/signup', (req, res) => {
    req.session.isAuthenticated ? res.redirect('/dashboard') : res.sendFile(path.join(__dirname, '../views/signup.html'));
});
app.get('*', (req, res) => {
    return res.redirect(req.session.isAuthenticated ? '/dashboard' : '/login')
});

app.post('/logout', (req, res) => {
    req.session.destroy(err => {
            if (err) {
                return res.redirect('/dashboard'); // Redirect back if there's an error
            }
            res.redirect('/login'); // Redirect to login page after logout
        });
});


function authenticateToken(req, res, next) {
    const token = req.headers['authorization'] && req.headers['authorization'].split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}


app.post('/login', async (req, res) => {
    const { name, password } = req.body;
    //Username and password must be > 3 and > 8 characters. This is checked on client-side but should be checked again to maintain security
    if (name.length < 3 || password < 8) return res.status(401).json({ data: "Invalid username or password. Please try again." });
    try {
        const rows = await new Promise((resolve, reject) => {//Get all accounts from database
            db.all(`SELECT * FROM accounts`, [], (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve(rows);
            });
        });
        //Finds user through name comparison after lowercase
        const user = rows.find(row => row.username.toLowerCase() === name.trim().toLowerCase());
        if (!user) {//If no user, return error
            return res.status(401).json({ data: "Account doesn't exist!" });
        }//Check password separately as Argon2 can be demanding.
        else if (await verifyPassword(user.password, password)) {//password is valid for the account
            req.session.isAuthenticated = true;
            req.session.userId = user.id;//save user id
            const token = jwt.sign({ accountId: user.id, username:user.username }, 'your_jwt_secret', { expiresIn: '1h' });
            return res.json({
                token,
                redirect: '/dashboard',
                userDetails: {
                    accountId: user.id, // Assuming you have an account ID in your user object
                    username: user.username//encrypt this later
                }
            });

        } else {
            return res.status(401).json({ data: "Invalid username or password. Please try again." });
        }
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ data: "Error creating user" });
    }
    
});
/**check authorisation when going back in history cuz how they can access
ACCESBILITY
TEXT SIZE
colour */

app.post('/signup', async (req, res) => {
    const { name, password, confirm_password } = req.body;
    //Check all details again on backend to maintain security
    const criteria = [//Criteria for valid credentials
        password.trim() === confirm_password.trim(),
        name.length >= 3 && name.length <= 15,
        password.length >= 8 && password.length <= 32, 
        /[A-Z]/.test(password),
        /[a-z]/.test(password), 
        /[0-9]/.test(password), 
        /[!@#$%^&*(),.?":{}|<>~`+\=\-_]/.test(password)//Regex for special characters
    ]
    if (!criteria.every(Boolean)) {//Check if one of the criteras are not met
        return res.status(401).send({ data: "reject" });
    }

    try {
        // Check if the username already exists
        const rows = await new Promise((resolve, reject) => {
            db.all(`SELECT * FROM accounts`, [], (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve(rows);
            });
        });
        //Returns true/false for if a user matches the specified username
        const user = rows.some(row => row.username.toLowerCase() === name.trim().toLowerCase());
        if (user) {//User found
            return res.status(401).send({ data: "This username already exists." });
        }
        await createUser(db, name, password);
        return res.json({ redirect: '/login?success=true' });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ data: "Error creating user" });
    }
});

app.post('/get_tasks', async (req, res) => {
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

function getTasksByAccountId(accountId, callback) {
    db.all(`SELECT * FROM tasks WHERE account_id = ?`, [accountId], (err, rows) => {
        if (err) {
            return callback(err);
        }
        callback(null, rows);
    });
}

app.post('/create_expresstask', async (req, res) => {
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

app.delete('/delete_task/:id', (req, res) => {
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

app.put('/update_task/:id', (req, res) => {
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


// Start the server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});





function querydata(table) {
    db.all(`SELECT * FROM ${table}`, [], (err, rows) => {
        if (err) {
            throw err;
        }
        rows.forEach((row) => {
            console.log(Object.values(row));//console.log(`${row.id}|`);
        });
    });
}

// Create a table
db.serialize(() => {//username UNIQUE NOT NULL,
    db.run(`CREATE TABLE IF NOT EXISTS accounts (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		username UNIQUE NOT NULL,
		password TEXT NOT NULL
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        priority INTEGER DEFAULT 0,
        due_date TEXT DEFAULT NULL,
        created_date TEXT DEFAULT CURRENT_TIMESTAMP,
        status INTEGER DEFAULT 0,
        recurring INTEGER DEFAULT 0,
        account_id INTEGER NOT NULL, --Ensures every task is linked to an account id
        FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )`);
    createUser(db, "admin", "password")
    createTask("test",1,(err, result) => {
        if (err) {
            console.error('Could not create task:', err);
        } else {
            console.log('Task created with ID:', result.id);
        }
    })
    createTask("testtesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttesttest",1,(err, result) => {
        if (err) {
            console.error('Could not create task:', err);
        } else {
            console.log('Task created with ID:', result.id);
        }
    })
});
function createTask(name, account_id, callback) {
    const sql = `INSERT INTO tasks (name, account_id)
                 VALUES (?, ?)`;

    db.run(sql, [name, account_id], function(err) {
        if (err) {
            console.error('Error creating task:', err);
            callback(err, null);
            return;
        }
        callback(null, { id: this.lastID }); // Return the ID of the newly created task
    });
}
// Close the database
/**db.close((err) => {
  if (err) {
    console.error(err.message);
  }
  console.log('Closed the database.');
}) */

/**const usernameRegex = /^[a-zA-Z0-9_]+$/;

function validateUsername(username) {
    if (usernameRegex.test(username)) {
        console.log("Valid username");
    } else {
        console.log("Invalid username: Only letters, numbers, and underscores are allowed.");
    }
}

validateUsername("John_Doe123"); // Valid
validateUsername("John Doe"); // Invalid (contains 

const usernameRegex = /^[a-zA-Z0-9_.-]+$/; // Allows dots, hyphens, and underscores

function validatePassword(password) {
    const uppercaseRegex = /[A-Z]/;
    const lowercaseRegex = /[a-z]/;
    const numberRegex = /[0-9]/;
    const specialCharRegex = /[!@#$%^&*(),.?":{}|<>]/;

    let errors = [];

    if (!uppercaseRegex.test(password)) {
        errors.push("Password must contain at least one uppercase letter.");
    }
    if (!lowercaseRegex.test(password)) {
        errors.push("Password must contain at least one lowercase letter.");
    }
    if (!numberRegex.test(password)) {
        errors.push("Password must contain at least one number.");
    }
    if (!specialCharRegex.test(password)) {
        errors.push("Password must contain at least one special character.");
    }

    if (errors.length > 0) {
        console.log("Password validation failed:");
        console.log(errors.join("\n"));
        return false;
    } else {
        console.log("Password is valid!");
        return true;
    }
}

validatePassword("Password123!"); // Valid
validatePassword("password"); // Fails: No uppercase, number, or special character




html
<input type="password" id="password" placeholder="Enter password" />
<div id="feedback"></div>

<script>
    const passwordInput = document.getElementById("password");
    const feedbackDiv = document.getElementById("feedback");

    passwordInput.addEventListener("input", () => {
        const password = passwordInput.value;
        let feedback = [];

        if (!/[A-Z]/.test(password)) feedback.push("Uppercase letter");
        if (!/[a-z]/.test(password)) feedback.push("Lowercase letter");
        if (!/[0-9]/.test(password)) feedback.push("Number");
        if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) feedback.push("Special character");

        feedbackDiv.textContent = feedback.length
            ? "Missing: " + feedback.join(", ")
            : "Password looks good!";
    });
</script>

only 1 space

const usernameRegex = /^[a-zA-Z0-9]+(?: [a-zA-Z0-9]+)*$/;

function validateUsername(username) {
    if (usernameRegex.test(username)) {
        console.log("Valid username");
    } else {
        console.log("Invalid username: Only letters, numbers, and single spaces between words are allowed.");
    }
}

validateUsername("John Doe"); // Valid
validateUsername("  John  "); // Invalid (leading/trailing spaces)
validateUsername("John  Doe"); // Invalid (multiple spaces)
const feedbackElement = document.querySelector("#feedback");

function updateFeedback(feedback) {
    feedbackElement.textContent = feedback || "";  // Set text or empty string
    feedbackElement.style.display = feedback ? "block" : "none";  // Hide if empty
} */