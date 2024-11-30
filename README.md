# Project Title

## Description
A brief description of your project, its purpose, and its key features.

## Directory Structure

## Getting Started

### Prerequisites
- List any prerequisites for your project (e.g., Node.js, npm).

### Installation
# Initialize database with schema
npm run db:init

How to run:
npm start

License info

# Project Name

## Available npm Scripts
### `start`
`npm run start`  
Starts the application by running `app.js` in the `.development` directory.

### `reset:securityquestion`
`npm run reset:securityquestion`  
Resets the security question for a specific user. This will update the security question in the database with a default value.

### `deleteuser`
`npm run deleteuser -- <username>`  
Deletes a user from the database by their username.

### `db:init`
`npm run db:init`  
Initializes the database by running the `init.js` script.

### `prestart`
`npm run prestart`  
This script runs before `start`. It executes `npm run db:init` to ensure the database is properly initialized before starting the application.

### `db:clear`
`npm run db:clear`  
Clears the entire database by running the `cleardb.js` script. Use with caution, as this will remove all data.

### `db:print`
`npm run db:print`  
Prints the contents of the database using the `printdb.js` script. Excludes sensitive info

### `db:migrate`
`npm run db:migrate`  
Runs database migrations using the `migrate.js` script. Typically used for applying schema changes or version updates to the database.

### `db:backup`
`npm run db:backup`  
Backs up the database by executing the `backup.js` script. Ensures that the current database state is saved for future recovery.

## How to Use
1. Clone the repository:  
`git clone <repo-url>`  
`cd <project-folder>`

2. Install dependencies:  
`npm install`

3. Use the appropriate `npm` script to perform the desired action. For example:
   - To start the application: `npm run start`
   - To reset a user's security question: `npm run reset:securityquestion`
   - To delete a user: `npm run deleteuser -- <username>`

## Notes
- Be careful when using destructive commands like `deleteuser` or `db:clear`, as they will permanently remove data.
- Make sure you have a backup of the database before running commands like `db:clear` or `db:backup`.

## License
[MIT License](LICENSE)