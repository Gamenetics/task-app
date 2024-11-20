require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const readline = require('readline');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken')
const rateLimit = require('express-rate-limit');
const db = require('./db');
const { isAuthenticated, createUser, verifyPassword, hashPassword } = require('./accounts/index');
const app = express();
const PORT = 3000;

const jwtSecret = process.env.JWT_SECRET;
const sessionKey = process.env.SESSIONKEY;

const SQLiteStore = require('connect-sqlite3')(session);

// Make development the default, only use production settings if explicitly set
const isProd = process.env.NODE_ENV === 'production';
const host = '127.0.0.1'//Its not working, fix it
// Configure session store with auto-cleanup
const sessionStore = new SQLiteStore({
    db: isProd ? 'sessions.db' : ':memory:',
    dir: isProd ? path.join(__dirname, '../.db') : undefined, 
    table: 'sessions',
    // Cleanup runs every 5 minutes to remove expired sessions
    cleanupInterval: 15 * 60 * 1000, // 15 minutes
    // Sessions expire after 24 hours of inactivity
    expires: 24 * 60 * 60 * 1000, // 24 hours
});

app.use(bodyParser.json());
app.use(session({
    store: sessionStore,
    secret: sessionKey,
    resave: true, // Changed to true to ensure session is saved
    saveUninitialized: false,//Don't need to save their session unless they logged in
    cookie: { 
        // Only use secure cookies in production (requires HTTPS)
        secure: false, // Only use secure in production
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        sameSite: 'lax', // Protect against CSRF
        dOnly: true
    } 
}));
app.use(express.static(path.join(__dirname, '../public')));
app.use(bodyParser.urlencoded({ extended: false }));

// Enable trust proxy
app.set('trust proxy', 1);

// Configure PWA headers
app.use((req, res, next) => {
    res.setHeader('Service-Worker-Allowed', '/');
    next();
});

// Serve service worker from root
app.get('/serviceworker.js', (req, res) => {
    res.sendFile(path.join(__dirname, '../serverworker.js'));
});

// Add offline fallback page
app.get('/offline.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../views/offline.html'));
});

app.get('/dashboard', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../views/dashboard.html'));
});

app.get('/tasks', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../views/tasks.html'));
});

const limiter = rateLimit({
    windowMs: 20 * 1000, // 20 seconds
    max: 5, // 15 requests per minute
    handler: (req, res, next) => {
        res.status(429).json({ feedback: 'Too many attempts. Please try again in 20 seconds.' });
    }
});

const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    let accessToken = authHeader && authHeader.split(' ')[1]; // Get access token from "Bearer TOKEN"
    // Retrieve the refresh token from the SQLite database
    const refreshToken = await new Promise((resolve, reject) => {
        if (!req.session.userId) {
            req.session.isAuthenticated = false; // Set session state
            resolve(null); // Unauthorized if no token
        }
        else {
            db.get(`SELECT refreshToken FROM accounts WHERE id = ?`, req.session.userId, (err, row) => {
                if (err) {
                    reject(err);
                } else if (row && row.refreshToken) {
                    resolve(row.refreshToken);
                } else {
                    // Handle the case where no row is found or refreshToken is null
                    resolve(null);
                }
            });
        }
    });
    if (!refreshToken) {
        req.session.isAuthenticated = false; // Set session state
        return res.sendStatus(401);// Unauthorized if no token
    }
    // Check if both tokens are valid
    jwt.verify(refreshToken, jwtSecret, async (err, user) => {
        if (err) {
            await new Promise((resolve, reject) => {
                req.session.destroy(err => {
                    if (err) {
                        console.error('Session destroy error:', err);
                        reject(err);
                    }
                    resolve();
                });
            });
            return res.status(401).json({ redirect: '/login' });
        } else {
            req.user = user
            jwt.verify(accessToken, jwtSecret, async (err, accessTokenUser) => {
                if (err) {
                    // Access token is invalid
                    const newAccessToken = await generateAccessToken(user);
                    accessToken = newAccessToken
                    return res.json({ accessToken: accessToken });
                }
                else {
                    return next();
                }
                // Access token is valid

            });

        }
    });
};

app.get('/api/username', isAuthenticated, (req, res) => {
    const userId = req.session.userId;
    db.get(`SELECT username FROM accounts WHERE id = ?`, [userId], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        if (!row) {
            return res.status(404).json({ feedback: 'User not found' });
        }
        res.json({ username: row.username });
    });
});
app.get('/api/settingsOverlay', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../views', 'templates', 'settingsOverlay.html'));
});
app.get('/api/topNavOverlay', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, '../views', 'templates', 'topNavOverlay.html'));
});
app.get('/api/authenticateToken', authenticateToken, async (req, res) => {
    try {
        req.session.isAuthenticated = true;
        req.session.userId = req.user.accountId;
        
        // Wait for session to be saved
        await new Promise((resolve, reject) => {
            req.session.save((err) => {
                if (err) {
                    console.error('Session save error:', err);
                    reject(err);
                }
                resolve();
            });
        });
        
        res.sendStatus(204);
    } catch (error) {
        console.error("Session save error:", error);
        res.status(500).json({ error: 'Failed to save session' });
    }
});

app.post('/api/getSecurityQuestion', async (req, res) => {
    const { name } = req.body;
    try {
        const data = await new Promise((resolve, reject) => {
            db.get(`SELECT securityQuestion FROM accounts WHERE username = ?`, name, (err, row) => {
                if (err) {
                    reject(err);
                } else if (!row || !row.securityQuestion) {
                    res.status(401).json({ feedback: 'No security question set, contact support' });
                } else {
                    resolve(row.securityQuestion);
                }
            });
        });
        res.json({ question: data });
    } catch (error) {
        console.error('Error getting security question:', error);
        res.status(500).json({ feedback: 'Internal Server Error' });
    }
});

app.post('/api/verifySecurityQuestion', async (req, res) => {
    const { name,userAnswer } = req.body;
    try {
        const data = await new Promise((resolve, reject) => {
            db.get(`SELECT securityQuestion FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) {
                    reject(err);
                }
                if (!row || !row.securityQuestion) {
                    return res.status(401).json({ result: 'No security question set, contact support' });
                } else {
                    resolve(row.securityQuestion);
                }
            });
        });
        if (data.split(":")[1] === userAnswer) {
            return res.json({ result: 'success' });
        } else {
            return res.status(401).json({ result: 'Incorrect answer' });
        }
    } catch (error) {
        console.error('Error verifying security question answer:', error);
        res.status(500).json({ result: 'Internal Server Error' });
    }
});

app.post('/api/setSecurityQuestion', isAuthenticated, async (req, res) => {
    const { data } = req.body;
    const userId = req.session.userId;
    try {
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET securityQuestion = ? WHERE id = ?`, [data, userId], (err) => {
                if (err) {
                    reject(err);
                }
                resolve();
            });
        });
        res.status(204).send();
    } catch (err) {
        console.error('Error setting security question and answer:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.get('/login', (req, res) => {
    req.session.isAuthenticated ? res.redirect('/dashboard') : res.sendFile(path.join(__dirname, '../views/auth/login.html'));
});

app.get('/signup', (req, res) => {
    req.session.isAuthenticated ? res.redirect('/dashboard') : res.sendFile(path.join(__dirname, '../views/auth/signup.html'));
});

app.post('/logout', async (req, res) => {
    const userId = req.session.userId;
    try {
        // Wait for session destruction to complete
        await new Promise((resolve, reject) => {
            req.session.destroy(err => {
                if (err) reject(err);
                resolve();
            });
        });
        
        // After session is destroyed, update the database
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET refreshToken = NULL WHERE id = ?`, [userId], err => {
                if (err) reject(err);
                resolve();
            });
        });
        
        res.redirect('/login');
    } catch (error) {
        console.error('Logout error:', error);
        res.redirect('/dashboard');
    }
});

async function generateAccessToken(user) {
    return jwt.sign(
        {
            accountId: user.id,
            username: user.username
        },
        jwtSecret, { expiresIn: '15m' }
    );//1h
}
async function generateTokens(user) {
    const accessToken = await generateAccessToken(user);
    const refreshToken = jwt.sign(
        {
            accountId: user.id
        },
        jwtSecret, { expiresIn: '1d' }
    );//1h
    await storeRefreshToken(user.id, refreshToken, 2 * 60);

    return accessToken //TODO prevent refresh token reuse
}

async function storeRefreshToken(userId, refreshToken, expiresIn) {
    const expiresAt = Date.now() + expiresIn * 1000;

    const statement = db.prepare(`
        UPDATE accounts
        SET refreshToken = ?, tokenExpiresAt = ?
        WHERE id = ?
    `);
    return new Promise((resolve, reject) => {
        statement.run(refreshToken, expiresAt, userId, (err) => {
            if (err) {
                reject(err);
            } else {
                statement.finalize();
                resolve();
            }
        });
    });
}

app.post('/login', limiter, async (req, res) => {
    const { name, password } = req.body;
    
    if (!(name.length >= 3 && name.length <= 15,
        password.length >= 8 && password.length <= 32)) return res.status(401).json({ feedback: "Invalid username or password. Please try again." });
    if (name === password) return res.status(401).json({ feedback: "Password cannot be the same as your username" });
    try {
        const rows = await new Promise((resolve, reject) => {
            db.all(`SELECT * FROM accounts`, [], (err, rows) => {
                if (err) return reject(err);
                resolve(rows);
            });
        });
        const user = rows.find(row => row.username.toLowerCase() === name.trim().toLowerCase());
        if (!user) {
            return res.status(401).json({ feedback: "Account doesn't exist!" });
        }//Check password separate as Argon2 is resource intensive
        if (await verifyPassword(user.password, password)) {
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Set session before generating tokens
            req.session.isAuthenticated = true;
            req.session.userId = user.id;
            
            // Save session before proceeding
            await new Promise((resolve, reject) => {
                req.session.save(err => {
                    if (err) reject(err);
                    resolve();
                });
            });

            const accessToken = await generateTokens(user);
            
            return res.json({
                accessToken,
                redirect: '/dashboard',
                userDetails: {
                    accountId: user.id,
                    username: user.username
                }
            });
        } else {
            return res.status(401).json({ feedback: "Invalid username or password. Please try again." });
        }
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ feedback: "Error logging in" });
    }
});
/**check authorisation when going back in history cuz how they can access
ACCESBILITY
TEXT SIZE
colour */

app.post('/signup', limiter, async (req, res) => {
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
        return res.status(401).send({ feedback: "reject" });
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
        // Check if the username already exists in the database
        const userExists = rows.some(row => row.username.toLowerCase() === name.trim().toLowerCase());

        if (userExists) { // User found
            // Return a 401 status with a message indicating the username already exists
            return res.status(401).send({ feedback: "This username already exists." });
        }
        await createUser(db, name, password);
        
        // After creating user, get the user data
        const user = await new Promise((resolve, reject) => {
            db.get(`SELECT * FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) return reject(err);
                resolve(row);
            });
        });

        // Set up session immediately after creating user
        req.session.isAuthenticated = true;
        req.session.userId = user.id;
        
        // Save session before redirecting
        await new Promise((resolve, reject) => {
            req.session.save(err => {
                if (err) reject(err);
                resolve();
            });
        });

        return res.json({ redirect: '/login?success=true' });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).send({ feedback: "Error creating user" });
    }
});

app.get('/api/tasks', isAuthenticated, async (req, res) => {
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

app.get('/api/hasSecurityQuestion', isAuthenticated, async (req, res) => {
    const account_id = req.session.userId;
    db.get('SELECT 1 FROM accounts WHERE id = ? AND securityQuestion IS NOT NULL', [account_id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        return res.json({ hasSecurityQuestion: !!row });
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

app.post('/createExpressTask', isAuthenticated, async (req, res) => {
    const account_id = req.session.userId
    createTask("Task Name", account_id, (err, result) => {
        if (err) {
            console.error('Could not create task:', err);
            res.sendStatus(401);
        } else {
            res.sendStatus(200);
        }
    })
});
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
app.delete('/deleteTask/:id', isAuthenticated, (req, res) => {
    const taskId = req.params.id;

    db.run(`DELETE FROM tasks WHERE id = ?`, [taskId], function (err) {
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

app.put('/api/updateTask', isAuthenticated, (req, res) => {
    const { taskId, updates: { name, description, due_date, priority, status } } = req.body;

    db.run(`UPDATE tasks SET 
            name = COALESCE(?, name), 
            description = COALESCE(?, description), 
            due_date = COALESCE(?, due_date), 
            priority = COALESCE(?, priority), 
            status = COALESCE(?, status) 
            WHERE id = ?`, 
            [name, description, due_date, priority, status, taskId], 
            function (err) {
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

app.put('/updateTaskName/:id', isAuthenticated, (req, res) => {
    const taskId = req.params.id;
    const { name } = req.body; // Get the new name from the request body

    db.run(`UPDATE tasks SET name = ? WHERE id = ?`, [name, taskId], function (err) {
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

app.put('/api/changePassword', limiter, isAuthenticated, async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmNewPassword } = req.body;
        const userId = req.session.userId
        const user = await new Promise((resolve, reject) => {
            db.get(`SELECT * FROM accounts WHERE id = ?`, userId, (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(row);
            });
        });
        const passwordValid = await verifyPassword(user.password, currentPassword);
        if (!passwordValid) {
            return res.status(401).json({ feedback: "Incorrect password" });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(401).json({ feedback: "New password and confirm new password do not match" });
        }

        const hashedPassword = await hashPassword(newPassword);
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET password = ? WHERE id = ?`, [hashedPassword, user.id], (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
        req.session.destroy(err => {
            if (err) {
                return res.redirect('/dashboard'); // Redirect back if there's an error
            }
            db.run(`UPDATE accounts SET refreshToken = NULL WHERE id = ?`, [userId], err => {
                if (err) {
                    console.log(err)
                    return res.status(500).json({ feedback: 'Failed to delete refresh token' });
                }
                res.json({test:""}); // Redirect to login page after logout
            });
        });
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).json({ feedback: "Error changing password" });
    }
});

app.put('/api/ResetPassword', limiter, async (req, res) => {
    try {
        const { newPassword, confirmNewPassword,name } = req.body;
        const user = await new Promise((resolve, reject) => {
            db.get(`SELECT * FROM accounts WHERE username = ?`, [name], (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(row);
            });
        });
        const samePassword = await verifyPassword(user.password, newPassword);
        if (samePassword) {
            return res.status(401).json({ feedback: "Can't use the same password" });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(401).json({ feedback: "New password and confirm new password do not match" });
        }

        const hashedPassword = await hashPassword(newPassword);
        await new Promise((resolve, reject) => {
            db.run(`UPDATE accounts SET password = ? WHERE id = ?`, [hashedPassword, user.id], (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
        res.json({placeholder:"success"});
    } catch (error) {
        console.error("Error:", error);
        return res.status(500).json({ feedback: "Error changing password" });
    }
});

app.listen(PORT, host, () => {
    console.log(`Server running at http://${host}:${PORT}`);
});

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

app.post('/api/searchName', async (req, res) => {
    const { name: username } = req.body;

    db.get(`SELECT 1 FROM accounts WHERE username = ?`, [username], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        return res.json({ result: row });
    });
    
});

app.post('/api/updateSettings', async (req, res) => {
    const { theme,fontSize } = req.body;
    const userId = req.session.userId;
    db.run(`UPDATE accounts SET fontSize = ?, theme = ? WHERE id = ?`, [fontSize, theme, userId], (err) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        return res.json({});
    });
});

app.post('/api/fetchSettings', isAuthenticated, async (req, res) => {
    const userId = req.session.userId;
    if (!userId) {
        return res.status(401).json({ feedback: 'Unauthorized' });
    }
    db.get(`SELECT theme, fontSize FROM accounts WHERE id = ?`, [userId], (err, row) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ feedback: 'Internal Server Error' });
        }
        res.json(row);
    });
});

app.get('*', (req, res) => {
    return res.redirect(req.session.isAuthenticated ? '/dashboard' : '/login')
});

function generateRandomPassword() {
    const length = 16;
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>/?';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return password;
}

/* Uncomment this section to reset and initialize the database
db.serialize(() => {
    db.run("DROP TABLE IF EXISTS accounts", (err) => {
        if (err) {
            console.error('Error dropping accounts table:', err);
        } else {
            console.log('Accounts table dropped');
        }
    });

    db.run("DROP TABLE IF EXISTS tasks", (err) => {
        if (err) {
            console.error('Error dropping tasks table:', err);
        } else {
            console.log('Tasks table dropped');
        }
    });
    db.run(`
        CREATE TABLE IF NOT EXISTS accounts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username UNIQUE NOT NULL,
            password TEXT NOT NULL,
            refreshToken TEXT,
            tokenExpiresAt INTEGER,
            securityQuestion TEXT,
            theme TEXT DEFAULT 'default', --settings
            fontSize INTEGER DEFAULT 2
        )
    `);
    db.run(`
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
        )
    `);
    createUser(db, "admin", "password").then(() => {
        db.run(`
            UPDATE accounts SET securityQuestion = 'test:test' WHERE id = 1
        `)
    })
});
*/

// Add cleanup on server shutdown
// In app.js
process.on('SIGINT', () => {
    // Close database connection
    if (db) {
        db.close(() => {
            console.log('Database connection closed');
        });
    }
    
    // Optional: Destroy sessions
    if (sessionStore && sessionStore.db) {
        sessionStore.db.close(() => {
            console.log('Session store closed');
            process.exit(0);
        });
    } else {
        process.exit(0);
    }
});