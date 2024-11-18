#!/bin/bash

# Define the database file
DB_FILE=".db/database.db"

# Check if the database file exists
if [ -f "$DB_FILE" ]; then
    echo "Clearing database: $DB_FILE"

    # Get a list of all tables in the database
    TABLES=$(sqlite3 "$DB_FILE" ".tables")

    # Loop through each table and delete it
    for TABLE in $TABLES; do
        echo "Dropping table: $TABLE"
        sqlite3 "$DB_FILE" "DROP TABLE $TABLE;"
    done

    echo "Database cleared."
else
    echo "Database file does not exist: $DB_FILE"
fi
