// Standalone script: `npm run db:init`
// Simply importing the db config module creates the SQLite file and applies the schema.
import db from '../config/db.js';

console.log('✅ Database initialized successfully at:', db.name);
db.close();
