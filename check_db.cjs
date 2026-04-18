const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join('C:', 'Users', 'stayr', 'AppData', 'Roaming', 'laikoapp-electron', 'LaikoRegistry.db');

try {
  const db = new Database(dbPath);
  console.log('--- Database Diagnostic ---');
  console.log('Path:', dbPath);
  
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('Tables:', tables.map(t => t.name).join(', '));
  
  const users = db.prepare("SELECT * FROM Users").all();
  console.log('Users in DB:', users.length);
  users.forEach(u => {
    console.log(`- ID: ${u.id}, Email: ${u.email}, Pwd: ${u.password}, Role: ${u.role}`);
  });
  
  db.close();
} catch (e) {
  console.error('Diagnostic error:', e);
}
