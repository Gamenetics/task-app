const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const readline = require('readline');
const bodyParser = require('body-parser');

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
app.use(express.static(path.join(__dirname, '../public'), {index: 'login.html'}));

app.get('/press', async (req, res) => {
    console.log("nani")
    try {
        const result = "lol"//await runTasks();
         // Get the input element by its ID
        var name = document.getElementById("myInput").value;
        var password = document.getElementById("myInput").value;
        console.log(name,password)
        res.send(result);
        createUser("lol", "realpass")
        querydata("accounts")
    } catch (error) {
        res.status(500).send('Error running tasks: ' + error.message);
    }
});
app.get('*', (req, res) => {
    res.redirect('/')
    //res.status(404).send('Page was not found!');
}); 

app.use(bodyParser.urlencoded({ extended: false }));

// Serve the HTML form file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Handle the form submission (POST request)
app.post('/submit', (req, res) => {
    const { name, password } = req.body;
    //res.send(`You entered: ${inputValue}${inputValue2}`);
    try {
        createUser(name, password)
        res.redirect('/')
    }
    catch{}
    querydata("accounts")
});

app.post('/login', (req, res) => {
    const { name, password } = req.body;
    error = null
    db.all(`SELECT * FROM accounts`, [], (err, rows) => {
		if (err) throw err;
		rows.forEach((row) => {
            console.log(row.id,row.username.trim(),row.password.trim())
            if (row.username.normalize() === name.trim().normalize()) {
                if (row.password.normalize() === password.trim().normalize()) {
                    return res.redirect('index.html')
                }
                else error = "Invalid username or password. Please try again."
            }
			//console.log(Object.values(row));//console.log(`${row.id}|`);
		});
        if (!error) error = "Account doesn't exist"
        res.send(`<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="login.css">
    <title>TaskSync</title>
</head>

<body>
    <h1>TaskSync</h1>
    <div class="main">
        <div class="form_container">
            <h2>Login</h2><br>
            <form action="/login" method="POST">
                <input type="text" id="name" name="name" minlength="3" maxlength="15" value="${name}" required>
                <input type="password" id="password" name="password" minlength="5" maxlength="15" value="${password}"
                    required>
                <h4 class="invalid">${error}</h4>
                <h3>Don't have an account? <span id="register">Register Now</span></h3>
                <button type="submit">LOGIN</button>
            </form>
        </div>
    </div>
</body>

</html>`)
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

//const stmt = db.prepare("INSERT INTO users (name, age) VALUES (?, ?)");
const INSERT_USER = "INSERT INTO accounts (username, password) VALUES (?, ?)";
//const INSERT_TASK = "INSERT INTO tasks (name, description, due_date, status) VALUES (?, ?, ?, ?)";
function newtable(name) {
	db.run(`CREATE TABLE IF NOT EXISTS ${name} (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		username TEXT NOT NULL,
		age INTEGER
	  )`);
	console.log("complete")
}

function createUser(username, pass) {
    const stmt = db.prepare(INSERT_USER);
    stmt.run(username.trim(), pass.trim(), function(err) {
        if (err) {
            console.error("Error inserting user:", err.message);
        } else {
            console.log(`User created with ID: ${this.lastID}`);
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

function askQuestion(query) {
    return new Promise((resolve) => {
        rl.question(query, (answer) => {
            resolve(answer);
        });
    });
}

async function getUserInput() {
	const x =await askQuestion("[close,create,view,delete*]\nAction: ")
    //const username = await askQuestion("Enter your username: ");
    //const password = await askQuestion("Enter your password: ");
    //console.log(`Username: ${username}, Password: ${password}`);
	return x
    rl.close(); // Close the interface
}

// Create a table
db.serialize(() => {//username UNIQUE NOT NULL,
  db.run(`CREATE TABLE IF NOT EXISTS accounts (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		username UNIQUE NOT NULL,
		password TEXT NOT NULL
  )`);
  createUser("admin", "password")
  //let input = view
  //querydata("accounts")
  //createUser("lol", "realpass")
  //querydata("accounts")
  console.log("lol")
  //if (input == "close") 
  //else if (input == "view") querydata(accounts)
  //else if (input == "create") {
	//	createUser(username, pass)
	//}
	//else console.log("invalid")
});

// Close the database
/**db.close((err) => {
  if (err) {
    console.error(err.message);
  }
  console.log('Closed the database.');
}) */