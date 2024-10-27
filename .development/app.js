const express = require('express');
const path = require('path');
const session = require('express-session');
const readline = require('readline');
const bodyParser = require('body-parser');
const db = require('./db');
const {isAuthenticated,createUser,hashPassword} = require('./accounts/index');
const app = express();
const PORT = 3000;



app.use(bodyParser.json());
app.use(session({
    secret: 'your-secret-key',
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

app.get('/login', (req, res) => {
    req.session.isAuthenticated ? res.redirect('/dashboard'): res.sendFile(path.join(__dirname, '../views/login.html'));
    db.all(`SELECT name FROM sqlite_master WHERE type='table';`, [], (err, tables) => {
        if (err) return console.error('Error fetching tables:', err.message);
    });
});
app.get('/signup', (req, res) => {
    req.session.isAuthenticated ? res.redirect('/dashboard'): res.sendFile(path.join(__dirname, '../views/signup.html'));
});
app.get('*', (req, res) => {
    return res.redirect(req.session.isAuthenticated ? '/dashboard': '/login')
});



app.post('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.redirect('/dashboard'); // Redirect back if there's an error
        }
        res.redirect('/login'); // Redirect to login page after logout
    });
});





app.post('/login', (req, res) => {
    const { name, password } = req.body;
    let error = "Account doesn't exist!"
    db.all(`SELECT * FROM accounts`, [], (err, rows) => {
        if (err) throw err;
        rows.forEach((row) => {
            if (row.username.normalize().toLowerCase() === name.trim().normalize().toLowerCase()) {
                if (row.password === hashPassword(password.trim(), row.salt)) {
                    error = null
                    req.session.isAuthenticated = true; // Set session variable
                    req.session.username = row.id;
                    return res.json({ redirect: '/dashboard' });
                }
                else error = "Invalid username or password. Please try again."
            }
            //console.log(Object.values(row));//console.log(`${row.id}|`);
        });
        if (error) {
            console.log("error login")
            res.status(401).json({ data: error });
        }
    });
});


app.post('/signup', (req, res) => {
    const { name, password, cpassword } = req.body;
    let error = null
    if (password.trim() != cpassword.trim() || name.length < 3 || name.length > 15 || password.length < 8 || password.length > 32) error = true
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) error = true
    if (error) return res.status(401).send({ data: "reject" });//Check again server side
    db.all(`SELECT * FROM accounts`, [], (err, rows) => {
        if (err) throw err;
        rows.forEach((row) => {
            if (row.username.normalize().toLowerCase() === name.trim().normalize().toLowerCase()) {
                return error = "This username already exists"
            }
        });
        if (error) res.status(401).send({ data: error });
        else {
            createUser(db,name, password)
            res.json({ redirect: '/login?success=true' });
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
    db.run(`CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username UNIQUE NOT NULL,
        theme text NOT NULL
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        priority INTEGER NOT NULL,
        date TEXT NOT NULL,
        completed INTEGER NOT NULL
    )`);
    createUser(db,"admin", "password")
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