const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const readline = require('readline');

const app = express();
const PORT = 3000;
// Create or open a database file
let db = new sqlite3.Database(':memory:', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to an in-memory database.');
    }
})

app.use(express.static('../public'));

app.get('/press', async (req, res) => {
    console.log("nani")
    try {
        const result = "lol"//await runTasks();
        res.send(result);
        createUser("lol", "realpass")
        querydata("accounts")
    } catch (error) {
        res.status(500).send('Error running tasks: ' + error.message);
    }
});
app.get('*', (req, res) => {
    res.status(404).send('Page not found');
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
// const stmt = db.prepare(insert_user)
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
    stmt.run(username, pass, function(err) {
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
		username TEXT NOT NULL,
		password TEXT NOT NULL
  )`);
  /*const stmt = db.prepare("INSERT INTO users (name, age) VALUES (?, ?)");
  stmt.run("Alice", 30);
  stmt.run("Bob", 25);
  stmt.finalize();**/
  //let input = view
  querydata("accounts")
  createUser("lol", "realpass")
  querydata("accounts")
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