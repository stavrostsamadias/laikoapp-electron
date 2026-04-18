import { app, BrowserWindow, ipcMain, shell, dialog } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import ExcelJS from 'exceljs'
import * as XLSX from 'xlsx'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
console.log('[Main Process] Starting main.js...');
console.log('[Main Process] __dirname:', __dirname);

process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Wait for Vite build finish
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null = null
let db: Database.Database | null = null

function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.cjs');

  win = new BrowserWindow({
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    width: 1400,
    height: 900,
    backgroundColor: '#000000',
  })

  // Capture renderer console logs
  win.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[Renderer Console] ${message} (at ${sourceId}:${line})`);
  });

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

const logPath = path.join(app.getPath('userData'), 'debug_db.log')
const logStream = fs.createWriteStream(logPath, { flags: 'a' })
const fileLog = (msg: string) => {
  console.log(msg)
  logStream.write(`[${new Date().toISOString()}] ${msg}\n`)
}

fileLog(`[Main Process] Starting main.js...`)
fileLog(`[Main Process] __dirname: ${__dirname}`)

// Database logic
const dbPath = path.join(app.getPath('userData'), 'LaikoRegistry.db')
fileLog(`Database path: ${dbPath}`)

ipcMain.handle('db-execute', async (_event, query, params = []) => {
  const diagLog = (msg: string) => {
    fs.appendFileSync(logPath, `[DIAG] ${new Date().toISOString()} ${msg}\n`);
    console.log(`[DIAG] ${msg}`);
  };

  if (!db) {
    diagLog('Initializing Database connection...');
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL');
    
    try {
      diagLog('Running Schema Initialization Chunks...');
      
      const tables = [
        `CREATE TABLE IF NOT EXISTS Users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          fullname TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          password TEXT NOT NULL,
          role TEXT DEFAULT 'USER',
          avatar TEXT
        );`,
        `CREATE TABLE IF NOT EXISTS Patients (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          firstname TEXT NOT NULL,
          lastname TEXT NOT NULL,
          amka TEXT NOT NULL UNIQUE,
          height TEXT,
          weight TEXT,
          description TEXT,
          personal_number TEXT UNIQUE
        );`,
        `CREATE TABLE IF NOT EXISTS Doctors (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          firstname TEXT NOT NULL,
          lastname TEXT NOT NULL,
          UNIQUE(firstname, lastname)
        );`,
        `CREATE TABLE IF NOT EXISTS Technologists (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          firstname TEXT NOT NULL,
          lastname TEXT NOT NULL,
          UNIQUE(firstname, lastname)
        );`,
        `CREATE TABLE IF NOT EXISTS Procedures (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE
        );`,
        `CREATE TABLE IF NOT EXISTS Materials (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          comments TEXT
        );`,
        `CREATE TABLE IF NOT EXISTS CalendarEvents (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          date TEXT NOT NULL,
          startTime TEXT NOT NULL,
          endTime TEXT NOT NULL,
          notified INTEGER DEFAULT 0
        );`,
        `CREATE TABLE IF NOT EXISTS Incidents (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          patient_id INTEGER,
          doctor_id INTEGER,
          tech_id INTEGER,
          proc_id INTEGER,
          incident_date TEXT,
          time_start TEXT,
          time_end TEXT,
          radiation_dose TEXT,
          radiation_time TEXT,
          height TEXT,
          weight TEXT,
          materials_used TEXT,
          FOREIGN KEY (patient_id) REFERENCES Patients (id),
          FOREIGN KEY (doctor_id) REFERENCES Doctors (id),
          FOREIGN KEY (tech_id) REFERENCES Technologists (id),
          FOREIGN KEY (proc_id) REFERENCES Procedures (id)
        );`,
        `CREATE TABLE IF NOT EXISTS AppMenus (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          route TEXT,
          parent_id INTEGER,
          is_system INTEGER DEFAULT 0,
          is_visible INTEGER DEFAULT 1,
          display_order INTEGER DEFAULT 0,
          is_locked INTEGER DEFAULT 0,
          tile_image TEXT,
          tile_color TEXT DEFAULT '#111',
          show_in_quick_menu INTEGER DEFAULT 1
        );`,
        `CREATE TABLE IF NOT EXISTS AppFields (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          menu_id INTEGER,
          label TEXT NOT NULL,
          type TEXT NOT NULL,
          required INTEGER DEFAULT 0,
          FOREIGN KEY (menu_id) REFERENCES AppMenus (id)
        );`,
        `CREATE TABLE IF NOT EXISTS AppData (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          field_id INTEGER,
          record_id INTEGER,
          value TEXT,
          FOREIGN KEY (field_id) REFERENCES AppFields (id)
        );`
      ];

      for (const t of tables) {
        diagLog(`Creating table part...`);
        db.exec(t);
      }

      // Migrating show_in_quick_menu if it doesn't exist
      try {
        db.exec("ALTER TABLE AppMenus ADD COLUMN show_in_quick_menu INTEGER DEFAULT 1");
        diagLog('Added show_in_quick_menu column');
      } catch (e) {}

      diagLog('Seeding Users...');
      const laikoExists = db.prepare("SELECT 1 FROM Users WHERE email = ?").get('laiko');
      if (!laikoExists) {
        db.prepare('INSERT INTO Users (fullname, email, password, role) VALUES (?, ?, ?, ?)').run('ΛΑΪΚΟ', 'laiko', '12345', 'USER');
      }
      
      const adminExists = db.prepare("SELECT 1 FROM Users WHERE email = ?").get('stayrostsamadias@yahoo.com');
      if (!adminExists) {
        db.prepare('INSERT INTO Users (fullname, email, password, role) VALUES (?, ?, ?, ?)').run('ΣΤΑΥΡΟΣ ΤΣΑΜΑΔΙΑΣ', 'stayrostsamadias@yahoo.com', 'Manufactory_39', 'ADMIN');
      }

      const mc = db.prepare("SELECT COUNT(*) as count FROM AppMenus").get() as any;
      if (mc.count === 0) {
        diagLog('Seeding AppMenus...');
        db.exec(`
          INSERT INTO AppMenus (title, route, display_order, is_system) VALUES ('Διαχείριση', NULL, 1, 1);
          INSERT INTO AppMenus (title, route, display_order, is_system) VALUES ('Προσωπικό', NULL, 2, 1);
          INSERT INTO AppMenus (title, route, display_order, is_system) VALUES ('Σύστημα', NULL, 3, 1);
        `);
        
        const mgtId = (db.prepare("SELECT id FROM AppMenus WHERE title = 'Διαχείριση'").get() as any).id;
        const persId = (db.prepare("SELECT id FROM AppMenus WHERE title = 'Προσωπικό'").get() as any).id;
        const sysId = (db.prepare("SELECT id FROM AppMenus WHERE title = 'Σύστημα'").get() as any).id;

        if (mgtId) {
          db.prepare('INSERT INTO AppMenus (title, route, parent_id, display_order, is_system) VALUES (?, ?, ?, ?, ?)').run('Νέο Περιστατικό', 'NewIncident', mgtId, 1, 1);
          db.prepare('INSERT INTO AppMenus (title, route, parent_id, display_order, is_system) VALUES (?, ?, ?, ?, ?)').run('Δημιουργία Ασθενούς', 'NewPatient', mgtId, 2, 1);
          db.prepare('INSERT INTO AppMenus (title, route, parent_id, display_order, is_system) VALUES (?, ?, ?, ?, ?)').run('Τύπος Επέμβασης', 'NewProcedure', mgtId, 3, 1);
          db.prepare('INSERT INTO AppMenus (title, route, parent_id, display_order, is_system) VALUES (?, ?, ?, ?, ?)').run('Δημιουργία Υλικού', 'NewMaterial', mgtId, 4, 1);
        }
        if (persId) {
          db.prepare('INSERT INTO AppMenus (title, route, parent_id, display_order, is_system) VALUES (?, ?, ?, ?, ?)').run('Δημιουργία Γιατρού', 'NewDoctor', persId, 1, 1);
          db.prepare('INSERT INTO AppMenus (title, route, parent_id, display_order, is_system) VALUES (?, ?, ?, ?, ?)').run('Δημιουργία Τεχνολόγου', 'NewTech', persId, 2, 1);
        }
        if (sysId) {
          db.prepare('INSERT INTO AppMenus (title, route, parent_id, display_order, is_system) VALUES (?, ?, ?, ?, ?)').run('Πρόγραμμα', 'Schedule', sysId, 1, 1);
          db.prepare('INSERT INTO AppMenus (title, route, parent_id, display_order, is_system, tile_image) VALUES (?, ?, ?, ?, ?, ?)').run('Ρυθμίσεις', 'Settings', sysId, 2, 1, '⚙️');
        }
      }
      diagLog('Database Initialization Complete.');
    } catch (e: any) {
      diagLog(`CRITICAL INITIALIZATION ERROR: ${e.message}`);
    }
  }

  try {
    const trimmedQuery = query.trim().toUpperCase();
    diagLog(`EXECUTING SQL: ${query.substring(0, 50)}...`);
    
    const stmt = db.prepare(query)
    if (trimmedQuery.startsWith('SELECT')) {
      const rows = stmt.all(...params)
      diagLog(`SELECT successful, rows: ${rows.length}`);
      return { 
        rows: { 
          length: rows.length, 
          item: (i: number) => rows[i],
          _array: rows 
        }, 
        insertId: null 
      }
    } else {
      const info = stmt.run(...params)
      diagLog(`WRITE successful, insertId: ${info.lastInsertRowid}`);
      return { 
        rows: { length: 0, _array: [] }, 
        insertId: Number(info.lastInsertRowid) 
      }
    }
  } catch (error: any) {
    diagLog(`EXECUTION ERROR: ${error.message} (Query: ${query.substring(0, 50)})`);
    return null;
  }
})

ipcMain.handle('ping', () => {
  fileLog('[Main Process] PING received');
  return 'pong';
});

// File Operations Handlers
ipcMain.handle('save-excel', async (_event, { filename, data }) => {
  if (!win) return;
  const { filePath } = await dialog.showSaveDialog(win, {
    title: 'Αποθήκευση Αναφοράς (Excel)',
    defaultPath: path.join(app.getPath('documents'), filename),
    filters: [{ name: 'Excel Files', extensions: ['xlsx'] }]
  });

  if (filePath) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Report');
    
    if (data.length > 0) {
      sheet.columns = Object.keys(data[0]).map(key => ({ header: key.toUpperCase(), key }));
      sheet.addRows(data);
    }
    
    await workbook.xlsx.writeFile(filePath);
    return filePath;
  }
  return null;
});

ipcMain.handle('save-pdf', async (_event, { filename, html }) => {
  if (!win) return;
  const { filePath } = await dialog.showSaveDialog(win, {
    title: 'Αποθήκευση Αναφοράς (PDF)',
    defaultPath: path.join(app.getPath('documents'), filename),
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
  });

  if (filePath) {
    // Note: Simple implementation using Electron's printToPDF
    // In a real app we might use jspdf on frontend or a more robust backend tool
    const pdfWin = new BrowserWindow({ show: false });
    await pdfWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    const pdfData = await pdfWin.webContents.printToPDF({});
    fs.writeFileSync(filePath, pdfData);
    pdfWin.destroy();
    return filePath;
  }
  return null;
});

ipcMain.handle('migrate-excel', async () => {
  const excelPath = 'e:\\LaikoApp\\LAIKO.xlsx';
  if (!fs.existsSync(excelPath)) {
    throw new Error('Το αρχείο LAIKO.xlsx δεν βρέθηκε στο e:\\LaikoApp');
  }

  try {
    const workbook = XLSX.readFile(excelPath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet) as any[];

    if (!db) {
      db = new Database(dbPath)
    }

    const insertIncident = db.prepare(`
      INSERT INTO Incidents (
        incident_date, time_start, time_end, radiation_dose, radiation_time, 
        height, weight, materials_used
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const transaction = db.transaction((records) => {
      for (const record of records) {
        insertIncident.run(
          record.date || null,
          record['time start'] || null,
          record['time end'] || null,
          record['ΔΟΣΗ'] || null,
          record['time aktinoskopishs'] || null,
          record.ypsos || null,
          record.varos || null,
          record.ylika || null
        );
      }
    });

    transaction(data);
    return { success: true, count: data.length };
  } catch (error: any) {
    console.error('Migration Error:', error);
    throw error;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(createWindow)
