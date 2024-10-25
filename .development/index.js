const express = require('express');
const path = require('path');
const session = require('express-session');
const sqlite3 = require('sqlite3').verbose();
const readline = require('readline');
const bodyParser = require('body-parser');
const crypto = require('crypto');

const app = express();
const PORT = 3000;
// Create or open a database file
let db = new sqlite3.Database(':memory:', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to an in-memory database.');
    }

}) //path.join(__dirname, 'public')
/**const db = new sqlite3.Database('database.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
    }
}); */

app.use(session({
    secret: 'your-secret-key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // Set to true if using HTTPS
}));

app.use('/css', express.static(path.join(__dirname, '../public/css')));


app.get('/index', isAuthenticated, (req, res) => {
    console.log("a")
    res.sendFile(path.join(__dirname, '../public/index.html'));
});
app.get('/login', (req, res) => {
    if (req.session.isAuthenticated) return res.sendFile(path.join(__dirname, '../public/index.html'));
    db.all(`SELECT name FROM sqlite_master WHERE type='table';`, [], (err, tables) => {
        if (err) {
            return console.error('Error fetching tables:', err.message);
        }

        console.log('Tables in the database:');
        tables.forEach((table) => {
            console.log(table.name);
        });
    });
    res.sendFile(path.join(__dirname, '../public/login.html'));
});

app.get('/register', (req, res) => {
    if (req.session.isAuthenticated) return res.sendFile(path.join(__dirname, '../public/index.html'));
    res.sendFile(path.join(__dirname, '../public/register.html'));
});
app.get('*', (req, res, next) => {
    if (!req.session.isAuthenticated) {
        return res.redirect('/login');
    }
    return res.redirect('/login');
    //next();
});



app.post('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.redirect('/mainpage.html'); // Redirect back if there's an error
        }
        res.redirect('/login'); // Redirect to login page after logout
    });
});

app.use(bodyParser.urlencoded({ extended: false }));



app.post('/login', (req, res) => {
    const { name, password } = req.body;
    console.log("attemping login")
    let error = "Account doesn't exist"
    db.all(`SELECT * FROM accounts`, [], (err, rows) => {
        if (err) throw err;
        rows.forEach((row) => {
            if (row.username.normalize() === name.trim().normalize()) {
                console.log(row.password)
                if (row.password === hashPassword(password.trim(), row.salt)) {
                    error = null
                    req.session.isAuthenticated = true; // Set session variable
                    req.session.username = row.id;
                    return res.redirect('/index')
                }
                else error = "Invalid username or password. Please try again."
            }
            //console.log(Object.values(row));//console.log(`${row.id}|`);
        });
        if (error) res.send(`<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="/css/login.css">
    <title>TaskSync</title>
</head>

<body>
    <h1>TaskSync</h1>
    <div class="main">
        <div class="form_container">
            <h2>Login</h2><br>
            <form action="/login" method="POST">
                <input type="text" id="name" name="name" minlength="3" maxlength="15" value="${name}" required><br>
                <input type="password" id="password" name="password" minlength="5" maxlength="15" value="${password}"
                    required>
                <h4 class="invalid">${error}</h4>
                <h3>Don't have an account? <a href="/register" id="register">Register Now</a></h3>
                <button type="submit">LOGIN</button>
            </form>
        </div>
    </div>
</body>

</html>`)
    });
});
function generateSalt(length = 16) {
    return crypto.randomBytes(length).toString('hex');
}

app.post('/register', (req, res) => {
    const { name, password, cpassword } = req.body;
    let error = null
    let userid = null
    db.all(`SELECT * FROM accounts`, [], (err, rows) => {
        if (err) throw err;
        if (password.trim() == cpassword.trim()) rows.forEach((row) => {
            if (row.username.normalize() === name.trim().normalize()) {
                return error = "This username already exists"
            }
            //console.log(Object.values(row));//console.log(`${row.id}|`);
        });
        else error = "Passwords do not match."

        if (error) res.send(`<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="/css/login.css">
    <title>TaskSync</title>
</head>

<body>
    <h1>TaskSync</h1>
    <div class="main">
        <div class="form_container">
            <h2>Register</h2><br>
            <form action="/register" method="POST">
                <input type="text" id="name" name="name" minlength="3" maxlength="15" value="${name}" required><br>
                <input type="password" id="password" name="password" minlength="5" maxlength="15"value="${password}"
                    required><br>
                <input type="password" id="cpassword" name="cpassword" minlength="5" maxlength="15" value="${cpassword}"
                    required><h4 class="invalid">${error}</h4>
                <h3>Already have an account? <a href="/login" id="register">Login</a></h3>
                <button type="submit">REGISTER</button>
            </form>
        </div>
    </div>
</body>

</html>`)
        else {
            console.log(userid)
            createUser(name, password)
            res.redirect('/login?success=true')
        }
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

const INSERT_USER = "INSERT INTO accounts (username, password, salt) VALUES (?, ?, ?)";
//const INSERT_TASK = "INSERT INTO tasks (name, description, due_date, status) VALUES (?, ?, ?, ?)";
function newtable(name) {
    db.run(`CREATE TABLE IF NOT EXISTS ${name} (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		username TEXT NOT NULL,
		age INTEGER
	  )`);
    console.log("complete")
}

function isAuthenticated(req, res, next) {
    console.log('Checking authentication...');
    if (req.session.isAuthenticated) {
        console.log('User is authenticated');
        return next();
    }
    console.log('User is not authenticated');
    res.redirect('/login');
}

function hashPassword(password, salt) {
    const hash = crypto.createHmac('sha256', salt) // Use SHA-256 and salt
        .update(password)           // Hash the password
        .digest('hex');             // Convert to hex string
    return hash;
}

function createUser(username, pass) {
    const stmt = db.prepare(INSERT_USER);
    let salt = generateSalt()
    let password = hashPassword(pass, salt)
    stmt.run(username.trim(), password.trim(), salt, function (err) {
        if (err) {
            console.error("Error inserting user:", err.message);
        } else {
            console.log(`User created with ID: ${this.lastID}`);
            db.run(`CREATE TABLE IF NOT EXISTS account_${this.lastID} (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username UNIQUE NOT NULL,
                password TEXT NOT NULL,
                salt TEXT NOT NULL
            )`);
        }
    });
    return stmt.finalize();
}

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
		password TEXT NOT NULL,
        salt TEXT NOT NULL
    )`);
    createUser("admin", "password")
});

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