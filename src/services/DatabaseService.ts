// Persistent session state for development/bridge failure
const initialSessionState: any = {
  menus: [
    { id: 100, title: 'Διαχείριση', route: null, parent_id: null, is_system: 1, display_order: 1, is_visible: 1, is_locked: 0, show_in_quick_menu: 0 },
    { id: 200, title: 'Προσωπικό', route: null, parent_id: null, is_system: 1, display_order: 2, is_visible: 1, is_locked: 0, show_in_quick_menu: 0 },
    { id: 300, title: 'Σύστημα', route: null, parent_id: null, is_system: 1, display_order: 3, is_visible: 1, is_locked: 0, show_in_quick_menu: 0 },
    { id: 101, title: 'Νέο Περιστατικό', route: 'NewIncident', parent_id: 100, is_system: 1, display_order: 1, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 102, title: 'Δημιουργία Ασθενούς', route: 'NewPatient', parent_id: 100, is_system: 1, display_order: 2, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 103, title: 'Τύπος Επέμβασης', route: 'NewProcedure', parent_id: 100, is_system: 1, display_order: 3, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 104, title: 'Δημιουργία Υλικού', route: 'NewMaterial', parent_id: 100, is_system: 1, display_order: 4, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 201, title: 'Δημιουργία Γιατρού', route: 'NewDoctor', parent_id: 200, is_system: 1, display_order: 1, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 202, title: 'Δημιουργία Τεχνολόγου', route: 'NewTech', parent_id: 200, is_system: 1, display_order: 2, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 301, title: 'Πρόγραμμα', route: 'Schedule', parent_id: 300, is_system: 1, display_order: 1, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 500, title: 'Settings', route: 'Settings', parent_id: null, is_system: 1, display_order: 9, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 401, title: 'Αναζήτηση', route: 'Search', parent_id: null, is_system: 1, display_order: 0, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 402, title: 'Αναφορές', route: 'Reports', parent_id: null, is_system: 1, display_order: 4, is_visible: 1, is_locked: 0, show_in_quick_menu: 1 },
    { id: 501, title: 'Διαχείριση Χρηστών', route: 'Settings_Users', parent_id: 500, is_system: 1, display_order: 1, is_visible: 1, is_locked: 0, show_in_quick_menu: 0 },
    { id: 502, title: 'Διαχείριση Μενού', route: 'Settings_Menus', parent_id: 500, is_system: 1, display_order: 2, is_visible: 1, is_locked: 0, show_in_quick_menu: 0 },
    { id: 503, title: 'Διαχείριση Πεδίων', route: 'Settings_Fields', parent_id: 500, is_system: 1, display_order: 3, is_visible: 1, is_locked: 0, show_in_quick_menu: 0 }
  ],
  users: [
    { id: 1, fullname: 'ΣΤΑΥΡΟΣ ΤΣΑΜΑΔΙΑΣ', email: 'stayrostsamadias@yahoo.com', role: 'ADMIN' },
    { id: 2, fullname: 'ΛΑΪΚΟ', email: 'laiko', role: 'USER' }
  ],
  fields: [],
  data: [],
  patients: [],
  doctors: [
    { id: 1, firstname: 'ΙΩΑΝΝΗΣ', lastname: 'ΠΑΠΑΔΟΠΟΥΛΟΣ' },
    { id: 2, firstname: 'ΜΑΡΙΑ', lastname: 'ΓΕΩΡΓΙΟΥ' }
  ],
  technologists: [
    { id: 1, firstname: 'ΝΙΚΟΛΑΟΣ', lastname: 'ΚΩΣΤΑΚΗΣ' },
    { id: 2, firstname: 'ΕΛΕΝΗ', lastname: 'ΜΑΡΚΟΥ' }
  ],
  procedures: [
    { id: 1, name: 'ΣΤΕΦΑΝΙΟΓΡΑΦΙΑ' },
    { id: 2, name: 'ΑΓΓΕΙΟΠΛΑΣΤΙΚΗ (PTCA)' },
    { id: 3, name: 'ΒΗΜΑΤΟΔΟΤΗΣ' }
  ],
  materials: [
    { id: 1, name: 'STENT DES', comments: 'Drug Eluting Stent' },
    { id: 2, name: 'GUIDE WIRE 0.014', comments: 'Standard wire' }
  ],
  incidents: []
};

if (!(window as any).sessionState) {
    (window as any).sessionState = JSON.parse(JSON.stringify(initialSessionState));
}
const sessionState = (window as any).sessionState;
// @ts-ignore
const { electronAPI } = window;
let ipc: any = null;
try {
  if (typeof window !== 'undefined' && !electronAPI) {
    const electron = require('electron');
    ipc = electron.ipcRenderer;
  }
} catch (e) {}

export const getDBConnection = async () => {
  console.log('[Frontend DB] getDBConnection called. electronAPI present:', !!electronAPI);
  const api = electronAPI || {
    ping: () => ipc?.invoke('ping'),
    dbExecute: (q: string, p: any[]) => ipc?.invoke('db-execute', q, p),
  };

  // Ping test
  try {
    const pingRes = await api.ping();
    console.log('[Frontend DB] Bridge PING Result:', pingRes);
  } catch (e) {
    console.warn('[Frontend DB] Bridge PING Error:', e);
  }

  if (!api.dbExecute) {
    console.error('[Frontend DB] NO DB EXECUTE METHOD AVAILABLE');
    throw new Error('Database access method missing');
  }
  
  return {
    executeSql: async (query: string, params: any[] = []) => {
      try {
        const uQuery = query.trim().toUpperCase();
        console.log('[Frontend DB] Executing:', query.substring(0, 50));
        let result = await api.dbExecute(query, params);
        console.log(`[Frontend DB] Result from bridge for [${query.substring(0, 20)}]:`, typeof result, result ? 'Value received' : 'Falsy received');
        
        if (!result) {
          console.warn('[Frontend DB] Bridge Fallback Active for:', uQuery);
          
          if (uQuery.includes('SELECT')) {
            let data: any[] = [];
            if (uQuery.includes('FROM APPMENUS')) {
                data = sessionState.menus;
                if (uQuery.includes('SHOW_IN_QUICK_MENU = 1')) {
                    data = data.filter((m: any) => m.show_in_quick_menu === 1);
                }
            }
            else if (uQuery.includes('FROM USERS')) data = sessionState.users;
            else if (uQuery.includes('FROM PATIENTS')) data = sessionState.patients;
            else if (uQuery.includes('FROM DOCTORS')) data = sessionState.doctors;
            else if (uQuery.includes('FROM TECHNOLOGISTS')) data = sessionState.technologists;
            else if (uQuery.includes('FROM PROCEDURES')) data = sessionState.procedures;
            else if (uQuery.includes('FROM MATERIALS')) data = sessionState.materials;
            else if (uQuery.includes('FROM INCIDENTS')) data = sessionState.incidents;
            else if (uQuery.includes('FROM APPFIELDS')) data = sessionState.fields.filter((f: any) => f.menu_id === params[0]);
            else if (uQuery.includes('FROM APPDATA')) {
               if (uQuery.includes('SELECT MAX(RECORD_ID)')) {
                   const max = sessionState.data.reduce((prev: number, curr: any) => Math.max(prev, curr.record_id), 0);
                   data = [{ maxId: max }];
               } else {
                   data = sessionState.data.filter((d: any) => sessionState.fields.some((f: any) => f.id === d.field_id && f.menu_id === params[0]));
               }
            } else if (uQuery.includes('COUNT(*)')) {
               let count = 0;
               if (uQuery.includes('FROM INCIDENTS')) count = sessionState.incidents.length;
               if (uQuery.includes('FROM PATIENTS')) count = sessionState.patients.length;
               data = [{ count }];
            }
            
            result = { rows: { length: data.length, _array: [...data] }, insertId: null };
          } else if (uQuery.startsWith('INSERT INTO USERS')) {
            const newUser = { id: Date.now(), fullname: params[0], email: params[1], role: params[3] };
            sessionState.users.push(newUser);
            result = { rows: { length: 0 }, insertId: newUser.id };
          } else if (uQuery.startsWith('INSERT INTO PATIENTS')) {
            const newPatient = { id: Date.now(), firstname: params[0], lastname: params[1], amka: params[2], height: params[3], weight: params[4], description: params[5], personal_number: params[6] };
            sessionState.patients.push(newPatient);
            result = { rows: { length: 0 }, insertId: newPatient.id };
          } else if (uQuery.startsWith('INSERT INTO DOCTORS')) {
            const newItem = { id: Date.now(), firstname: params[0], lastname: params[1] };
            sessionState.doctors.push(newItem);
            result = { rows: { length: 0 }, insertId: newItem.id };
          } else if (uQuery.startsWith('INSERT INTO TECHNOLOGISTS')) {
            const newItem = { id: Date.now(), firstname: params[0], lastname: params[1] };
            sessionState.technologists.push(newItem);
            result = { rows: { length: 0 }, insertId: newItem.id };
          } else if (uQuery.startsWith('INSERT INTO PROCEDURES')) {
            const newItem = { id: Date.now(), name: params[0] };
            sessionState.procedures.push(newItem);
            result = { rows: { length: 0 }, insertId: newItem.id };
          } else if (uQuery.startsWith('INSERT INTO MATERIALS')) {
            const newItem = { id: Date.now(), name: params[0], comments: params[1] };
            sessionState.materials.push(newItem);
            result = { rows: { length: 0 }, insertId: newItem.id };
          } else if (uQuery.startsWith('INSERT INTO INCIDENTS')) {
            const newItem = { id: Date.now(), patient_id: params[0], doctor_id: params[1], tech_id: params[2], proc_id: params[3], incident_date: params[4], time_start: params[5], time_end: params[6], radiation_dose: params[7], radiation_time: params[8], height: params[9], weight: params[10], materials_used: params[11] };
            sessionState.incidents.push(newItem);
            result = { rows: { length: 0 }, insertId: newItem.id };
          } else if (uQuery.startsWith('INSERT INTO APPMENUS')) {
            const newMenu = { 
                id: Date.now(), 
                title: params[0], 
                display_order: params[1], 
                tile_image: params[2], 
                tile_color: params[3], 
                is_system: params[4] || 0, 
                show_in_quick_menu: params[5] !== undefined ? params[5] : 1,
                is_visible: 1, 
                is_locked: 0 
            };
            sessionState.menus.push(newMenu);
            result = { rows: { length: 0 }, insertId: newMenu.id };
          } else if (uQuery.startsWith('INSERT INTO APPFIELDS')) {
            const newField = { id: Date.now(), menu_id: params[0], label: params[1], type: params[2], required: 0 };
            sessionState.fields.push(newField);
            result = { rows: { length: 0 }, insertId: newField.id };
          } else if (uQuery.startsWith('INSERT INTO APPDATA')) {
            const newData = { id: Date.now(), field_id: params[0], record_id: params[1], value: params[2] };
            sessionState.data.push(newData);
            result = { rows: { length: 0 }, insertId: newData.id };
          } else if (uQuery.startsWith('DELETE FROM')) {
            if (uQuery.includes('USERS')) sessionState.users = sessionState.users.filter((u: any) => u.id !== params[0]);
            if (uQuery.includes('APPMENUS')) sessionState.menus = sessionState.menus.filter((m: any) => m.id !== params[0]);
            if (uQuery.includes('APPFIELDS')) sessionState.fields = sessionState.fields.filter((f: any) => f.id !== params[0]);
            if (uQuery.includes('PATIENTS')) sessionState.patients = sessionState.patients.filter((p: any) => p.id !== params[0]);
            if (uQuery.includes('DOCTORS')) sessionState.doctors = sessionState.doctors.filter((d: any) => d.id !== params[0]);
            if (uQuery.includes('TECHNOLOGISTS')) sessionState.technologists = sessionState.technologists.filter((t: any) => t.id !== params[0]);
            if (uQuery.includes('PROCEDURES')) sessionState.procedures = sessionState.procedures.filter((p: any) => p.id !== params[0]);
            if (uQuery.includes('MATERIALS')) sessionState.materials = sessionState.materials.filter((m: any) => m.id !== params[0]);
            if (uQuery.includes('INCIDENTS')) sessionState.incidents = sessionState.incidents.filter((i: any) => i.id !== params[0]);
            if (uQuery.includes('APPDATA')) {
                if (uQuery.includes('RECORD_ID = ?')) sessionState.data = sessionState.data.filter((d: any) => d.record_id !== params[0]);
                else sessionState.data = sessionState.data.filter((d: any) => d.id !== params[0]);
            }
            result = { rows: { length: 0 }, insertId: null };
          } else if (uQuery.startsWith('UPDATE')) {
             if (uQuery.includes('APPMENUS')) {
                 const id = params[params.length - 1];
                 const menu = sessionState.menus.find((m: any) => m.id === id);
                 if (menu) {
                    if (uQuery.includes('IS_VISIBLE')) menu.is_visible = params[0];
                    else if (uQuery.includes('IS_LOCKED')) menu.is_locked = params[0];
                    else if (uQuery.includes('SHOW_IN_QUICK_MENU')) menu.show_in_quick_menu = params[0];
                    else {
                        menu.title = params[0];
                        menu.tile_image = params[1];
                        menu.tile_color = params[2];
                        if (params.length > 4) menu.show_in_quick_menu = params[3];
                    }
                 }
             } else if (uQuery.includes('PATIENTS')) {
                 const id = params[params.length - 1];
                 const p = sessionState.patients.find((p: any) => p.id === id);
                 if (p) {
                    p.firstname = params[0]; p.lastname = params[1]; p.amka = params[2];
                    p.height = params[3]; p.weight = params[4]; p.description = params[5];
                    p.personal_number = params[6];
                 }
             }
             result = { rows: { length: 0 }, insertId: null };
          } else {
             result = { rows: { length: 0 }, insertId: null };
          }
        }

        const finalResult = {
           rows: {
             length: (result && result.rows) ? result.rows.length : 0,
             _array: (result && result.rows) ? result.rows._array : [],
             item: (i: number) => ((result && result.rows && result.rows._array) ? result.rows._array[i] : {})
           },
           insertId: result ? result.insertId : null
        };

        if (result && result.rows) {
          finalResult.rows.length = result.rows.length || 0;
          finalResult.rows._array = result.rows._array || [];
          finalResult.insertId = result.insertId;
        } else if (result && typeof result.insertId === 'number') {
           finalResult.insertId = result.insertId;
        }

        return [finalResult];
      } catch (error) {
        console.error("[Frontend DB] SQL Error:", error);
        throw error;
      }
    }
  };
};

export const initDB = async () => {
    const db = await getDBConnection();
    // Table creation and seeding is now handled centrally by electron/main.ts
    // We only call it here if we need to perform extra frontend-only initialization
    return db;
};
