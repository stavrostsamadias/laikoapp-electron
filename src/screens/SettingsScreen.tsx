import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, TextInput, Modal } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getDBConnection } from '../services/DatabaseService';

// @ts-ignore
const { electronAPI } = window;

interface SettingsProps {
    initialView?: 'overview' | 'users' | 'menus' | 'fields';
}

const SettingsScreen = ({ initialView = 'overview' }: SettingsProps) => {
    const { logout, user } = useAuth();
    const [currentView, setCurrentView] = useState(initialView);
    const [menus, setMenus] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [isMenuModalVisible, setMenuModalVisible] = useState(false);
    const [isFieldModalVisible, setFieldModalVisible] = useState(false);
    const [isUserModalVisible, setUserModalVisible] = useState(false);
    
    // Menu Form
    const [menuTitle, setMenuTitle] = useState('');
    const [menuImage, setMenuImage] = useState('');
    const [menuColor, setMenuColor] = useState('#111');
    const [selectedMenuId, setSelectedMenuId] = useState<number | null>(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [showInQuickMenu, setShowInQuickMenu] = useState(true);
    
    // Field Form
    const [fieldLabel, setFieldLabel] = useState('');
    const [fieldType, setFieldType] = useState('text');
    const [currentFields, setCurrentFields] = useState<any[]>([]);

    // User Form
    const [userFullname, setUserFullname] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [userPassword, setUserPassword] = useState('');
    const [userRole, setUserRole] = useState<'USER' | 'ADMIN'>('USER');

    useEffect(() => {
        loadData();
    }, [currentView]);

    const loadData = async () => {
        if (currentView === 'menus' || currentView === 'overview') loadMenus();
        if (currentView === 'users') loadUsers();
    };

    const loadMenus = async () => {
        try {
            const db = await getDBConnection();
            const res = await db.executeSql('SELECT * FROM AppMenus ORDER BY display_order ASC');
            const items = [];
            for (let i = 0; i < res[0].rows.length; i++) {
                items.push(res[0].rows.item(i));
            }
            setMenus(items);
        } catch (e) { console.error(e); }
    };

    const loadUsers = async () => {
        try {
            const db = await getDBConnection();
            const res = await db.executeSql('SELECT id, fullname, email, role FROM Users');
            const items = [];
            for (let i = 0; i < res[0].rows.length; i++) {
                items.push(res[0].rows.item(i));
            }
            setUsers(items);
        } catch (e) { console.error(e); }
    };

    const handleDeleteUser = async (id: number) => {
        Alert.alert('Διαγραφή', 'Είστε σίγουροι ότι θέλετε να διαγράψετε αυτόν τον χρήστη;', [
            { text: 'Όχι' },
            { text: 'Ναι', onPress: async () => {
                try {
                    const db = await getDBConnection();
                    await db.executeSql('DELETE FROM Users WHERE id = ?', [id]);
                    loadUsers();
                } catch (e) { console.error(e); }
            }}
        ]);
    };

    const handleAddUser = async () => {
        if (!userFullname.trim() || !userEmail.trim() || !userPassword.trim()) {
            Alert.alert('Σφάλμα', 'Παρακαλώ συμπληρώστε όλα τα πεδία.');
            return;
        }
        try {
            const db = await getDBConnection();
            await db.executeSql(
                'INSERT INTO Users (fullname, email, password, role) VALUES (?, ?, ?, ?)',
                [userFullname.trim(), userEmail.trim(), userPassword.trim(), userRole]
            );
            Alert.alert('Επιτυχία', 'Ο χρήστης προστέθηκε!');
            setUserModalVisible(false);
            setUserFullname('');
            setUserEmail('');
            setUserPassword('');
            loadUsers();
        } catch (e) { console.error(e); }
    };

    const handleAddMenu = async () => {
        if (!menuTitle.trim()) return;
        try {
            const db = await getDBConnection();
            if (isEditMode && selectedMenuId) {
                await db.executeSql(
                    'UPDATE AppMenus SET title = ?, tile_image = ?, tile_color = ?, show_in_quick_menu = ? WHERE id = ?',
                    [menuTitle.trim(), menuImage.trim(), menuColor.trim(), showInQuickMenu ? 1 : 0, selectedMenuId]
                );
                Alert.alert('Ενημέρωση', 'Το μενού ενημερώθηκε!');
            } else {
                await db.executeSql(
                    'INSERT INTO AppMenus (title, display_order, tile_image, tile_color, is_system, show_in_quick_menu) VALUES (?, ?, ?, ?, ?, ?)', 
                    [menuTitle.trim(), menus.length + 1, menuImage.trim(), menuColor.trim(), 0, showInQuickMenu ? 1 : 0]
                );
                Alert.alert('Επιτυχία', 'Νέο μενού προστέθηκε!');
            }
            resetMenuForm();
            loadMenus();
        } catch (e) { console.error(e); }
    };

    const resetMenuForm = () => {
        setMenuTitle('');
        setMenuImage('');
        setMenuColor('#111');
        setSelectedMenuId(null);
        setIsEditMode(false);
        setShowInQuickMenu(true);
        setMenuModalVisible(false);
    };

    const openEditMenu = (menu: any) => {
        setMenuTitle(menu.title);
        setMenuImage(menu.tile_image || '');
        setMenuColor(menu.tile_color || '#111');
        setShowInQuickMenu(menu.show_in_quick_menu === 1);
        setSelectedMenuId(menu.id);
        setIsEditMode(true);
        setMenuModalVisible(true);
    };

    const toggleVisibility = async (id: number, current: number) => {
        try {
            const db = await getDBConnection();
            await db.executeSql('UPDATE AppMenus SET is_visible = ? WHERE id = ?', [current === 1 ? 0 : 1, id]);
            loadMenus();
        } catch (e) { console.error(e); }
    };

    const toggleLock = async (id: number, current: number) => {
        try {
            const db = await getDBConnection();
            await db.executeSql('UPDATE AppMenus SET is_locked = ? WHERE id = ?', [current === 1 ? 0 : 1, id]);
            loadMenus();
        } catch (e) { console.error(e); }
    };

    const handleDeleteMenu = (id: number, isSystem: number) => {
        if (isSystem) {
            Alert.alert('Προσοχή', 'Δεν είναι δυνατή η διαγραφή συστημικού μενού.');
            return;
        }
        Alert.alert('Διαγραφή', 'Είστε σίγουροι;', [
            { text: 'Όχι' },
            { text: 'Ναι', onPress: async () => {
                try {
                    setMenus(prev => prev.filter(m => m.id !== id));
                    const db = await getDBConnection();
                    await db.executeSql('DELETE FROM AppMenus WHERE id = ?', [id]);
                    loadMenus();
                } catch (e) { console.error(e); }
            }}
        ]);
    };

    const openFieldManager = async (menuId: number) => {
        setSelectedMenuId(menuId);
        try {
            const db = await getDBConnection();
            const res = await db.executeSql('SELECT * FROM AppFields WHERE menu_id = ?', [menuId]);
            const items = [];
            for (let i = 0; i < res[0].rows.length; i++) {
                items.push(res[0].rows.item(i));
            }
            setCurrentFields(items);
            setFieldModalVisible(true);
        } catch (e) { console.error(e); }
    };

    const handleAddField = async () => {
        if (!fieldLabel.trim() || selectedMenuId === null) return;
        try {
            const db = await getDBConnection();
            await db.executeSql('INSERT INTO AppFields (menu_id, label, type) VALUES (?, ?, ?)', [selectedMenuId, fieldLabel.trim(), fieldType]);
            setFieldLabel('');
            openFieldManager(selectedMenuId);
        } catch (e) { console.error(e); }
    };

    const handleDeleteField = async (fieldId: number) => {
        try {
            const db = await getDBConnection();
            await db.executeSql('DELETE FROM AppFields WHERE id = ?', [fieldId]);
            if (selectedMenuId !== null) openFieldManager(selectedMenuId);
        } catch (e) { console.error(e); }
    };

    const handleLogout = () => {
        Alert.alert('Αποσύνδεση', 'Είστε σίγουροι;', [
            { text: 'Ακύρωση', style: 'cancel' },
            { text: 'Αποσύνδεση', style: 'destructive', onPress: logout }
        ]);
    };

    const renderMenusManagement = () => (
        <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>ΔΙΑΧΕΙΡΙΣΗ ΜΕΝΟΥ & ΦΟΡΜΩΝ</Text>
                <TouchableOpacity style={styles.addBtn} onPress={() => setMenuModalVisible(true)}>
                    <Text style={styles.addBtnText}>+ ΝΕΟ ΜΕΝΟΥ</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.menuGrid}>
                {menus.map(menu => (
                    <View key={menu.id} style={[styles.menuCard, { borderLeftColor: menu.tile_color || '#111', borderLeftWidth: 4 }]}>
                        <View style={styles.menuCardHeader}>
                            <Text style={styles.menuCardTitle}>{menu.title.toUpperCase()}</Text>
                            <View style={styles.badgeRow}>
                                {menu.is_system === 1 && <Text style={styles.systemBadge}>SYS</Text>}
                                {menu.is_locked === 1 && <Text style={styles.lockBadge}>🔒</Text>}
                            </View>
                        </View>
                        
                        <View style={styles.menuActions}>
                            <TouchableOpacity style={styles.actionIcon} onPress={() => toggleVisibility(menu.id, menu.is_visible)}>
                                <Text style={{color: menu.is_visible ? '#0078D4' : '#444'}}>{menu.is_visible ? '👁️' : '🕶️'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.actionIcon} onPress={() => toggleLock(menu.id, menu.is_locked)}>
                                <Text style={{opacity: menu.is_locked ? 1 : 0.3}}>🔒</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.actionIcon} onPress={() => openEditMenu(menu)}>
                                <Text>✏️</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.actionIcon} onPress={() => openFieldManager(menu.id)}>
                                <Text>⚙️</Text>
                            </TouchableOpacity>
                            {menu.is_system === 0 && (
                                <TouchableOpacity style={styles.actionIcon} onPress={() => handleDeleteMenu(menu.id, menu.is_system)}>
                                    <Text style={{color: '#ff4444'}}>🗑️</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );

    const renderUsersManagement = () => (
        <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>ΔΙΑΧΕΙΡΙΣΗ ΧΡΗΣΤΩΝ</Text>
                <TouchableOpacity style={styles.addBtn} onPress={() => setUserModalVisible(true)}>
                    <Text style={styles.addBtnText}>+ ΝΕΟΣ ΧΡΗΣΤΗΣ</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.userList}>
                {users.map(u => (
                    <View key={u.id} style={styles.userCard}>
                        <View style={styles.userAvatar}>
                            <Text style={styles.avatarText}>{u.fullname.charAt(0).toUpperCase()}</Text>
                        </View>
                        <View style={{flex: 1, marginLeft: 15}}>
                            <Text style={styles.userName}>{u.fullname}</Text>
                            <Text style={styles.userEmail}>{u.email} • {u.role}</Text>
                        </View>
                        <View style={{flexDirection: 'row'}}>
                            <TouchableOpacity style={styles.actionIcon} onPress={() => Alert.alert('Πληροφορία', 'Η επεξεργασία θα προστεθεί σύντομα.')}>
                                <Text>✏️</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.actionIcon} onPress={() => handleDeleteUser(u.id)}>
                                <Text style={{color: '#ff4444'}}>🗑️</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.tabBar}>
                <TouchableOpacity onPress={() => setCurrentView('overview')} style={[styles.tab, currentView === 'overview' && styles.activeTab]}>
                    <Text style={[styles.tabText, currentView === 'overview' && styles.activeTabText]}>ΕΠΙΣΚΟΠΗΣΗ</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setCurrentView('users')} style={[styles.tab, currentView === 'users' && styles.activeTab]}>
                    <Text style={[styles.tabText, currentView === 'users' && styles.activeTabText]}>ΧΡΗΣΤΕΣ</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setCurrentView('menus')} style={[styles.tab, currentView === 'menus' && styles.activeTab]}>
                    <Text style={[styles.tabText, currentView === 'menus' && styles.activeTabText]}>ΜΕΝΟΥ & ΦΟΡΜΕΣ</Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.headerRow}>
                    <Text style={styles.title}>
                        {currentView === 'overview' ? 'Ρυθμίσεις Συστήματος' : 
                         currentView === 'users' ? 'Διαχείριση Χρηστών' : 'Διαχείριση Μενού'}
                    </Text>
                    <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                        <Text style={styles.logoutBtnText}>Logout</Text>
                    </TouchableOpacity>
                </View>

                {currentView === 'overview' && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>ΠΛΗΡΟΦΟΡΙΕΣ ΣΥΣΤΗΜΑΤΟΣ</Text>
                        <Text style={styles.infoText}>Χρήστης: {user?.fullname}</Text>
                        <Text style={styles.infoText}>Ρόλος: {user?.role}</Text>
                        <Text style={styles.infoText}>Bάση Δεδομένων: SQLite (Local)</Text>
                        
                        {user?.role === 'ADMIN' && (
                            <View style={{marginTop: 30}}>
                                <Text style={[styles.sectionTitle, {color: '#E01E22'}]}>ΠΑΛΑΙΑ ΔΕΔΟΜΕΝΑ (ΜΕΤΑΦΟΡΑ)</Text>
                                <TouchableOpacity 
                                    style={[styles.confirmBtn, {backgroundColor: '#E01E22', marginTop: 15, width: 250}]} 
                                    onPress={async () => {
                                        if (!electronAPI) return;
                                        try {
                                            Alert.alert('Migration', 'Έναρξη μεταφοράς από LAIKO.xlsx...');
                                            const res = await electronAPI.migrateExcel();
                                            Alert.alert('Migration Success', `Μεταφέρθηκαν ${res.count} εγγραφές επιτυχώς!`);
                                        } catch (e: any) {
                                            Alert.alert('Migration Error', e.message);
                                        }
                                    }}
                                >
                                    <Text style={styles.confirmBtnText}>IMPORT FROM LAIKO.XLSX</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                )}

                {currentView === 'users' && renderUsersManagement()}
                {currentView === 'menus' && renderMenusManagement()}
                
            </ScrollView>

            {/* Modal for New/Edit User */}
            <Modal visible={isUserModalVisible} transparent animationType="fade">
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Νέος Χρήστης</Text>
                        <Text style={styles.modalLabel}>ΟΝΟΜΑΤΕΠΩΝΥΜΟ</Text>
                        <TextInput style={styles.modalInput} value={userFullname} onChangeText={setUserFullname} placeholder="Σωτήρης Παπαδόπουλος" placeholderTextColor="#666" />
                        <Text style={styles.modalLabel}>EMAIL / USERNAME</Text>
                        <TextInput style={styles.modalInput} value={userEmail} onChangeText={setUserEmail} placeholder="user@laiko.gr" placeholderTextColor="#666" autoCapitalize="none" />
                        <Text style={styles.modalLabel}>ΚΩΔΙΚΟΣ ΠΡΟΣΒΑΣΗΣ</Text>
                        <TextInput style={styles.modalInput} value={userPassword} onChangeText={setUserPassword} secureTextEntry placeholder="******" placeholderTextColor="#666" />
                        
                        <View style={[styles.modalBtnRow, {marginBottom: 20}]}>
                            <TouchableOpacity onPress={() => setUserRole('USER')} style={[styles.roleBtn, userRole === 'USER' && styles.activeRole]}>
                                <Text style={styles.roleBtnText}>ΧΡΗΣΤΗΣ</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => setUserRole('ADMIN')} style={[styles.roleBtn, userRole === 'ADMIN' && styles.activeRole]}>
                                <Text style={styles.roleBtnText}>ΔΙΑΧΕΙΡΙΣΤΗΣ</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.modalBtnRow}>
                            <TouchableOpacity onPress={() => setUserModalVisible(false)}><Text style={styles.cancelLink}>Άκυρο</Text></TouchableOpacity>
                            <TouchableOpacity style={styles.confirmBtn} onPress={handleAddUser}>
                                <Text style={styles.confirmBtnText}>Προσθήκη</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal for New/Edit Menu */}
            <Modal visible={isMenuModalVisible} transparent animationType="fade">
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>{isEditMode ? 'Επεξεργασία Μενού' : 'Νέο Μενού Επιλογών'}</Text>
                        <Text style={styles.modalLabel}>ΤΙΤΛΟΣ ΜΕΝΟΥ</Text>
                        <TextInput style={styles.modalInput} placeholder="π.χ. Προσωρινά Υλικά" placeholderTextColor="#666" value={menuTitle} onChangeText={setMenuTitle} />
                        <Text style={styles.modalLabel}>URI ΦΩΤΟΓΡΑΦΙΑΣ (TILE)</Text>
                        <TextInput style={styles.modalInput} placeholder="file:///..." placeholderTextColor="#666" value={menuImage} onChangeText={setMenuImage} />
                        <Text style={styles.modalLabel}>ΧΡΩΜΑ TILE (HEX)</Text>
                        <TextInput style={styles.modalInput} placeholder="#0078D4" placeholderTextColor="#666" value={menuColor} onChangeText={setMenuColor} />
                        <View style={styles.modalBtnRow}>
                            <TouchableOpacity onPress={resetMenuForm}><Text style={styles.cancelLink}>Άκυρο</Text></TouchableOpacity>
                            <TouchableOpacity style={{flexDirection: 'row', alignItems: 'center', marginBottom: 25}} onPress={() => setShowInQuickMenu(!showInQuickMenu)}>
                                <View style={{width: 20, height: 20, borderWidth: 1, borderColor: '#0078D4', backgroundColor: showInQuickMenu ? '#0078D4' : 'transparent', marginRight: 10, borderRadius: 2}} />
                                <Text style={{color: '#fff', fontSize: 13}}>Εμφάνιση στο Quick Menu</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.confirmBtn} onPress={handleAddMenu}>
                                <Text style={styles.confirmBtnText}>{isEditMode ? 'Ενημέρωση' : 'Προσθήκη'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal for Field Manager */}
            <Modal visible={isFieldModalVisible} transparent animationType="slide">
                <View style={styles.modalBackdrop}>
                    <View style={[styles.modalContent, { width: 600, maxHeight: '80%' }]}>
                        <Text style={styles.modalTitle}>Διαχείριση Πεδίων Φόρμας</Text>
                        <View style={styles.fieldAdder}>
                            <TextInput style={[styles.modalInput, { flex: 1, marginRight: 10, marginBottom: 0 }]} placeholder="Label" placeholderTextColor="#666" value={fieldLabel} onChangeText={setFieldLabel} />
                            <View style={styles.pickerSim}>
                                {['text', 'number', 'textarea', 'date', 'photo', 'file'].map(t => (
                                    <TouchableOpacity key={t} style={[styles.typeChip, fieldType === t && styles.activeChip]} onPress={() => setFieldType(t)}>
                                        <Text style={[styles.chipText, fieldType === t && styles.activeChipText]}>{t}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            <TouchableOpacity style={styles.addFieldBtn} onPress={handleAddField}>
                                <Text style={styles.addFieldBtnText}>+</Text>
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.fieldsList}>
                            {currentFields.map(f => (
                                <View key={f.id} style={styles.fieldItem}>
                                    <Text style={styles.fieldLabel}>{f.label} ({f.type})</Text>
                                    <TouchableOpacity onPress={() => handleDeleteField(f.id)}><Text style={{color: '#ff4444'}}>✕</Text></TouchableOpacity>
                                </View>
                            ))}
                        </ScrollView>
                        <TouchableOpacity style={styles.closeBtn} onPress={() => setFieldModalVisible(false)}><Text style={styles.closeBtnText}>Κλείσιμο</Text></TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000' },
    tabBar: { flexDirection: 'row', backgroundColor: '#0a0a0a', borderBottomWidth: 1, borderBottomColor: '#1a1a1a', paddingHorizontal: 40 },
    tab: { paddingVertical: 15, marginRight: 30, borderBottomWidth: 2, borderBottomColor: 'transparent' },
    activeTab: { borderBottomColor: '#0078D4' },
    tabText: { color: '#666', fontSize: 11, fontWeight: 'bold' },
    activeTabText: { color: '#0078D4' },
    content: { padding: 60, paddingTop: 40 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 50 },
    title: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
    logoutBtn: { backgroundColor: '#1a1a1a', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 4, borderWidth: 1, borderColor: '#333' },
    logoutBtnText: { color: '#ff4444', fontWeight: 'bold', fontSize: 12 },
    section: { marginBottom: 60 },
    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
    sectionTitle: { color: '#0078D4', fontSize: 12, fontWeight: 'bold', letterSpacing: 1.5 },
    addBtn: { backgroundColor: '#0078D4', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 4 },
    addBtnText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
    menuGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    menuCard: { backgroundColor: '#0a0a0a', width: 250, padding: 20, borderRadius: 8, marginRight: 20, marginBottom: 20, borderWidth: 1, borderColor: '#1a1a1a' },
    menuCardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    menuCardTitle: { color: '#fff', fontSize: 14, fontWeight: 'bold', flex: 1 },
    badgeRow: { flexDirection: 'row' },
    systemBadge: { color: '#0078D4', fontSize: 9, fontWeight: 'bold', backgroundColor: 'rgba(0,120,212,0.1)', paddingHorizontal: 4, borderRadius: 2, marginRight: 5 },
    lockBadge: { fontSize: 12 },
    menuActions: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#111', paddingTop: 15 },
    actionIcon: { padding: 5 },
    userList: { marginTop: 10 },
    userCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0a0a0a', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#1a1a1a' },
    userAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' },
    avatarText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    userName: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
    userEmail: { color: '#666', fontSize: 12, marginTop: 2 },
    infoText: { color: '#ccc', fontSize: 14, marginBottom: 12 },
    modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { backgroundColor: '#1a1a1a', width: 450, padding: 35, borderRadius: 8, borderWidth: 1, borderColor: '#333' },
    modalTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 25 },
    modalLabel: { color: '#888', fontSize: 10, fontWeight: 'bold', marginBottom: 8, letterSpacing: 1 },
    modalInput: { backgroundColor: '#000', color: '#fff', padding: 15, borderRadius: 4, marginBottom: 25, borderWidth: 1, borderColor: '#222' },
    roleBtn: { flex: 1, paddingVertical: 12, backgroundColor: '#000', alignItems: 'center', borderRadius: 4, marginRight: 10, borderWidth: 1, borderColor: '#222' },
    activeRole: { backgroundColor: '#0078D4', borderColor: '#0078D4' },
    roleBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 11 },
    modalBtnRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
    cancelLink: { color: '#888', marginRight: 25 },
    confirmBtn: { backgroundColor: '#0078D4', paddingHorizontal: 25, paddingVertical: 12, borderRadius: 4 },
    confirmBtnText: { color: '#fff', fontWeight: 'bold' },
    fieldAdder: { flexDirection: 'row', alignItems: 'center', marginBottom: 30 },
    pickerSim: { flexDirection: 'row', backgroundColor: '#000', padding: 5, borderRadius: 4, marginRight: 10 },
    typeChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 3 },
    activeChip: { backgroundColor: '#0078D4' },
    chipText: { color: '#666', fontSize: 10, fontWeight: 'bold' },
    activeChipText: { color: '#fff' },
    addFieldBtn: { backgroundColor: '#0078D4', width: 45, height: 45, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
    addFieldBtnText: { color: '#fff', fontSize: 24 },
    fieldsList: { minHeight: 150, backgroundColor: '#0a0a0a', borderRadius: 4, padding: 15, marginBottom: 25 },
    fieldItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#111' },
    fieldLabel: { color: '#ccc', fontSize: 13 },
    closeBtn: { backgroundColor: '#333', height: 45, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
    closeBtnText: { color: '#fff', fontWeight: 'bold' }
});

export default SettingsScreen;
