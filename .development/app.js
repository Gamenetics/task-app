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


app.get('/index', isAuthenticated, (req, res) => {
    console.log("a")
    res.sendFile(path.join(__dirname, '../views/index.html'));
});

app.get('/login', (req, res) => {
    if (req.session.isAuthenticated) return res.sendFile(path.join(__dirname, '../views/index.html'));
    db.all(`SELECT name FROM sqlite_master WHERE type='table';`, [], (err, tables) => {
        if (err) {
            return console.error('Error fetching tables:', err.message);
        }

        console.log('Tables in the database:');
        tables.forEach((table) => {
            console.log(table.name);
        });
    });
    res.sendFile(path.join(__dirname, '../views/login.html'));
});

app.get('/register', (req, res) => {
    if (req.session.isAuthenticated) return res.sendFile(path.join(__dirname, '../views/index.html'));
    res.sendFile(path.join(__dirname, '../views/register.html'));
});
app.get('*', (req, res) => {
    if (req.session.isAuthenticated) {
        return res.redirect('/index');
    }
    else return res.redirect('/login');
});



app.post('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.redirect('/index'); // Redirect back if there's an error
        }
        res.redirect('/login'); // Redirect to login page after logout
    });
});





app.post('/login', (req, res) => {
    const { name, password } = req.body;
    console.log(name,password)
    let error = "Account doesn't exist!"
    db.all(`SELECT * FROM accounts`, [], (err, rows) => {
        if (err) throw err;
        rows.forEach((row) => {
            if (row.username.normalize() === name.trim().normalize()) {
                if (row.password === hashPassword(password.trim(), row.salt)) {
                    error = null
                    req.session.isAuthenticated = true; // Set session variable
                    req.session.username = row.id;
                    return res.json({ redirect: '/index' });
                }
                else error = "Invalid username or password. Please try again."
            }
            //console.log(Object.values(row));//console.log(`${row.id}|`);
        });
        if (error) {
            console.log("error")
            res.status(401).json({ message: error });
        }
    });
});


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

        if (error) res.status(401).send({ message: error });
        else {
            console.log(userid)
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
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username UNIQUE NOT NULL,
        password TEXT NOT NULL,
        salt TEXT NOT NULL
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