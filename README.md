# TaskSync

## Overview
A task management application that helps users organize their work through a web interface. 

Key features:
- User authentication system with a security question
- Task creation, editing, and organization
- Offline mode capability with PWA support
- Rate-limited API endpoints
- Database backup and management tools
- Customizable user settings (theme, font size)
- Task metrics and notifications

## Directory Structure
├── .db/ # Database directory
│ 
├── .development/ # Server-side application code 
│ ├── config/ # Config files 
│ │ └── db.js # Database config
│ │
│ ├── middleware/ # middlewares
│ │
│ ├── routes/ # API routes 
│ │ 
│ ├── utils/ # functions 
│ │ 
│ ├── app.js # Main application  
│ └── db.js 
│ 
├── public/ # Client-side assets 
│ ├── fonts/
│ ├── icons/
│ ├── css/
│ └── js/ # Frontend JavaScript
├── scripts/ # Database management scripts 
├── views/ # HTML pages/templates 
├── schema.sql #Schema 
└── serviceworker.js # PWA service worker

## Getting Started

### Prerequisites
- Nodejs (v14 or higher)
- npm (v6 or higher)
- Required packages:
  - express (^4.21.1)
  - sqlite3 (^5.1.7)
  - argon2 (^0.41.1)
  - jsonwebtoken (^9.0.2)
  - dotenv (^16.4.5) 
  - express-session (^1.18.1)
  - connect-sqlite3 (^0.9.15) 
  - express-rate-limit (^7.4.1)

### Installation
1. Clone the repository:  
`git clone <repo-url>`  
`cd <project-folder>`

2. Install dependencies:  
`npm install`

3. Initialise the database with schema:  
`npm run db:init`

### Usage
Start the application:  
`npm start`
If running on production:
`NODE_ENV=production npm start`

## Available npm Scripts
### `start`
`npm start` or `NODE_ENV=production npm start` for production.
Starts the application by running `app.js` in the `.development` directory.

### `reset:securityquestion`
`npm run reset:securityquestion`  
Resets the security question for a specific user. This will update the security question in the database with a default value.

### `deleteuser`
`npm run deleteuser -- <username>`  
Deletes a user from the database by their username.

### `db:init`
`npm run db:init`  
Initialises the database by running the `init.js` script.

### `prestart`
`npm run prestart`  
This script runs before `start`. It executes `npm run db:init` to ensure the database is properly initialised before starting the application.

### `db:clear`
`npm run db:clear`  
Clears the entire database by running the `cleardb.js` script. Use with caution, as this will remove all data.

### `db:print`
`npm run db:print`  
Prints the contents of the database using the `printdb.js` script. Excludes sensitive info.

### `db:backup`
`npm run db:backup`  
Backs up the database by executing the `backup.js` script. Ensures that the current database state is saved in the same directory with the current timestamp.

## How to Use
Use the appropriate `npm` script to perform the desired action. For example:
- To start the application: `npm run start`
- To reset a user's security question: `npm run reset:securityquestion`
- To delete a user: `npm run deleteuser -- <username>`

## Notes
- Be careful when using commands like `deleteuser` or `db:clear`, as they will permanently remove data.
- Make sure you have a backup of the database before running commands like `db:clear` or `db:backup`.

## Instructions for updating
Backup the database using  `db:backup`
Increment version in service worker and networkManager.js

## License
This project is licensed under the GNU General Public License v3.0 - see the [LICENSE](LICENSE) file for details.