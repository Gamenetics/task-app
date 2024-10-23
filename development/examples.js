//setup
const sqlite3 = require('sqlite3').verbose();

// Create or open a database
const db = new sqlite3.Database('./example.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});
/*const db = new sqlite3.Database('/c/Programming/school/assessment12_1/.db/database.db', (err) => {
  if (err) {
    console.error(err.message);
  }
  else console.log('Connected.');
});**/
//new table
});
/** 
function timedifference(current, target) {
	diff = (target.getTime() - current.getTime())/ 864e5;//day

	day = Math.floor(diff)
	hour = (diff - Math.floor(diff)) * 24;
	minute = day < 0 ? Math.floor((hour - Math.floor(hour))* 60) : 0;
	hour = Math.floor(hour)
	return `${day < 1 ? "" : `${day} Days`}${hour < 1 ? "" : ` ${hour} Hrs`}${minute < 1 ? "" : ` ${minute} m`}`;
}

function hourdiff(current, target) {
	return Math.floor((target.getTime() - current.getTime()) / 36e5);
}

function versioncheck(current, database, skip = false) {
	const half = database.half
	let nextversion = new Date(`${database.date} 9:00:00`);
	let diff = hourdiff(current, nextversion);
	if (diff <= 0) {
		nextversion = new Date(nextversion.getTime() + 18144e5)
		database.update +=1
		database.date = `${nextversion.getMonth() + 1}/${nextversion.getDate()}/${nextversion.getFullYear()}`;
		database.half === 1 ? (database.version = (database.version * 10 + 1) / 10, database.half = 0) : database.half = 1;
		fs.writeFileSync("/home/williamzhang7515/discord/main/vdb.json", JSON.stringify(database));
	}
	
	else if (diff > 499 && half === 0 && skip === false) { return "maintenance" }
	else if (diff > 497 && skip === false) return "LIVE"
	else return timedifference(current, nextversion);
}

setInterval(function () {	
	let timerdb = {}
	timers = JSON.parse(fs.readFileSync("/home/williamzhang7515/discord/main/db.json"))
	const logchannel = client.channels.cache.get('1168864393816199170')
	logchannel.send(`-------${new Date()}------\nTimers updated\n---------------\n\n`)
	let currentdate = new Date();
	//Loading times

	let database = JSON.parse(fs.readFileSync("/home/williamzhang7515/discord/main/vdb.json"));
	timediff = versioncheck(currentdate, database);
	if (timediff === "maintenance") timerdb["version"] = `Maintenance: ${versioncheck(currentdate, database, true)}`;
	else timerdb["version"] = database.half === 0 ? `${database.version} Phase 2: ${timediff}` : `${(database.version * 10 + 1) / 10} Update: ${timediff}`;

	timers.forEach(function (data) {
		try {
			const name = data.name
			const type = data.type
			const channel = client.channels.cache.get(data.id)
			if (type === "version") channel.setName(timerdb["version"]);
			else if (type === "custom") {
				timediff = hourdiff(currentdate, new Date(data.time));
				if (timediff < 0) return channel.setName(`${name} Over`);
				channel.setName(`${name}: ${timedifference(currentdate, new Date(data.time))}`);
			}
			else logchannel.send(`--------system error------ ${type}\n\n${data}\n-------------------------\n\n`)
		}
		catch (e) {
			const channel = client.channels.cache.get("1168864393816199170")
			channel.send(`critical error: ${e}\n<@471261518114193408>`)
			if(client.channels.cache.get(data.id) === undefined)  { 
				channel.send(`${data.name} - Deleted`)
				let rawdata = JSON.parse(fs.readFileSync("/home/williamzhang7515/discord/main/db.json"));
				for (let i = 0; i < rawdata.length; i++) {
					if (rawdata[i].id == data.id) {
						rawdata.splice(i, 1); 
						fs.writeFileSync("/home/williamzhang7515/discord/main/db.json", JSON.stringify(rawdata));
						return;
					}
				}
			} 
		}
	})
}, 600000);
db.run(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      position TEXT,
      salary REAL
    )
  `, (err) => {
    if (err) {
      console.error('Error creating table:', err.message);
    } else {
      console.log('Table created successfully.');
    }
  });
//insert
const insert = `INSERT INTO employees (name, position, salary) VALUES (?, ?, ?)`;
db.run(insert, ['Alice', 'Developer', 70000], (err) => {
  if (err) {
    console.error('Error inserting data:', err.message);
  } else {
    console.log('Data inserted successfully.');
  }
});


//read
db.all(`SELECT * FROM employees`, [], (err, rows) => {
    if (err) {
      console.error('Error reading data:', err.message);
    } else {
      rows.forEach((row) => {
        console.log(`${row.id}: ${row.name} - ${row.position} - $${row.salary}`);
      });
    }
  });

//upload data
const update = `UPDATE employees SET salary = ? WHERE name = ?`;
db.run(update, [75000, 'Alice'], (err) => {
  if (err) {
    console.error('Error updating data:', err.message);
  } else {
    console.log('Data updated successfully.');
  }
});


//delete
const del = `DELETE FROM employees WHERE name = ?`;
db.run(del, ['Alice'], (err) => {
    if (err) {
      console.error('Error deleting data:', err.message);
    } else {
      console.log('Data deleted successfully.');
    }
  });
  
//delete table
db.run(`DROP TABLE IF EXISTS employees`, (err) => {
    if (err) {
      console.error('Error dropping table:', err.message);
    } else {
      console.log('Table dropped successfully.');
    }
  });

//delete all tables
db.serialize(() => {
    db.all(`SELECT name FROM sqlite_master WHERE type='table'`, [], (err, tables) => {
      if (err) {
        console.error('Error fetching tables:', err.message);
      } else {
        tables.forEach((table) => {
          db.run(`DROP TABLE IF EXISTS ${table.name}`, (err) => {
            if (err) console.error(`Error dropping table ${table.name}:`, err.message);
            else console.log(`Table ${table.name} dropped.`);
          });
        });
      }
    });
  });

//end
db.close((err) => {
    if (err) {
      console.error('Error closing the database:', err.message);
    } else {
      console.log('Database connection closed.');
    }
  });
  