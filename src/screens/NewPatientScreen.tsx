import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, FlatList, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getDBConnection } from '../services/DatabaseService';

const NewPatientScreen = () => {
    const { user } = useAuth();
    const [firstname, setFirstname] = useState('');
    const [lastname, setLastname] = useState('');
    const [amka, setAmka] = useState('');
    const [personalNumber, setPersonalNumber] = useState('');
    const [height, setHeight] = useState('');
    const [weight, setWeight] = useState('');
    const [description, setDescription] = useState('');
    
    const [patients, setPatients] = useState<any[]>([]);
    const [editingId, setEditingId] = useState<number | null>(null);

    useEffect(() => {
        loadPatients();
    }, []);

    const loadPatients = async () => {
        try {
            const db = await getDBConnection();
            const results = await db.executeSql('SELECT * FROM Patients ORDER BY id DESC');
            const items = [];
            for (let i = 0; i < results[0].rows.length; i++) {
                items.push(results[0].rows.item(i));
            }
            setPatients(items);
        } catch (e) {
            console.error(e);
        }
    };

    const handleSave = async () => {
        if (!firstname.trim() || !lastname.trim() || !amka.trim()) {
            Alert.alert('Σφάλμα', 'Όνομα, Επώνυμο και ΑΜΚΑ είναι υποχρεωτικά.');
            return;
        }

        // AMKA Validation (11 digits)
        if (!/^\d{11}$/.test(amka.trim())) {
            Alert.alert('Σφάλμα', 'Το ΑΜΚΑ πρέπει να αποτελείται από ακριβώς 11 ψηφία.');
            return;
        }

        // Personal Number Validation (12 alphanumeric)
        if (personalNumber.trim() && !/^[A-Za-z0-9]{3}\d{9}$/.test(personalNumber.trim())) {
            Alert.alert('Σφάλμα', 'Ο Προσωπικός Αριθμός (ΠΑ) πρέπει να έχει 12 χαρακτήρες (3 γράμματα/ψηφία + 9 ψηφία ΑΦΜ).');
            return;
        }
        try {
            const db = await getDBConnection();
            if (editingId) {
                await db.executeSql(
                    'UPDATE Patients SET firstname = ?, lastname = ?, amka = ?, height = ?, weight = ?, description = ?, personal_number = ? WHERE id = ?',
                    [firstname.trim(), lastname.trim(), amka.trim(), height, weight, description, personalNumber, editingId]
                );
                Alert.alert('Επιτυχία', 'Τα στοιχεία του ασθενή ενημερώθηκαν!');
            } else {
                await db.executeSql(
                    'INSERT INTO Patients (firstname, lastname, amka, height, weight, description, personal_number) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [firstname.trim(), lastname.trim(), amka.trim(), height, weight, description, personalNumber]
                );
                Alert.alert('Επιτυχία', 'Ο ασθενής αποθηκεύτηκε!');
            }
            resetForm();
            loadPatients();
        } catch (e) {
            console.error(e);
            Alert.alert('Σφάλμα', 'Το ΑΜΚΑ ή ο Προσωπικός Αριθμός υπάρχει ήδη.');
        }
    };

    const resetForm = () => {
        setFirstname(''); setLastname(''); setAmka(''); setPersonalNumber('');
        setHeight(''); setWeight(''); setDescription('');
        setEditingId(null);
    };

    const handleEdit = (p: any) => {
        setFirstname(p.firstname);
        setLastname(p.lastname);
        setAmka(p.amka);
        setPersonalNumber(p.personal_number || '');
        setHeight(p.height || '');
        setWeight(p.weight || '');
        setDescription(p.description || '');
        setEditingId(p.id);
    };

    const handleDelete = (id: number) => {
        Alert.alert(
            'Επιβεβαίωση',
            'Θέλετε να διαγράψετε αυτόν τον ασθενή;',
            [
                { text: 'Όχι' },
                { 
                    text: 'Ναι', 
                    onPress: async () => {
                        try {
                            const db = await getDBConnection();
                            await db.executeSql('DELETE FROM Patients WHERE id = ?', [id]);
                            loadPatients();
                        } catch (e) {
                            Alert.alert('Σφάλμα', 'Δεν είναι δυνατή η διαγραφή.');
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.tableRow}>
            <View style={styles.idCol}><Text style={styles.cellText}>{item.id}</Text></View>
            <View style={styles.nameCol}><Text style={styles.cellText}>{item.lastname} {item.firstname}</Text></View>
            <View style={styles.amkaCol}><Text style={styles.cellText}>{item.amka}</Text></View>
            <View style={styles.actionCol}>
                <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionBtn}><Text>✏️</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionBtn}><Text>🗑️</Text></TouchableOpacity>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{editingId ? 'Επεξεργασία Ασθενή' : 'Δημιουργία Ασθενούς'}</Text>
            
            <View style={styles.formContainer}>
                <View style={styles.row}>
                    <View style={styles.field}><Text style={styles.label}>ΟΝΟΜΑ</Text><TextInput style={styles.input} value={firstname} onChangeText={setFirstname} /></View>
                    <View style={styles.field}><Text style={styles.label}>ΕΠΩΝΥΜΟ</Text><TextInput style={styles.input} value={lastname} onChangeText={setLastname} /></View>
                </View>
                <View style={styles.row}>
                    <View style={styles.field}><Text style={styles.label}>ΑΜΚΑ</Text><TextInput style={styles.input} value={amka} onChangeText={setAmka} keyboardType="numeric" /></View>
                    <View style={styles.field}><Text style={styles.label}>ΠΡΟΣΩΠΙΚΟΣ ΑΡΙΘΜΟΣ</Text><TextInput style={styles.input} value={personalNumber} onChangeText={setPersonalNumber} /></View>
                </View>
                <View style={styles.row}>
                    <View style={[styles.field, { flex: 0.5 }]}><Text style={styles.label}>ΥΨΟΣ (cm)</Text><TextInput style={styles.input} value={height} onChangeText={setHeight} keyboardType="numeric" /></View>
                    <View style={[styles.field, { flex: 0.5 }]}><Text style={styles.label}>ΒΑΡΟΣ (kg)</Text><TextInput style={styles.input} value={weight} onChangeText={setWeight} keyboardType="numeric" /></View>
                </View>
                <View style={styles.field}><Text style={styles.label}>ΠΕΡΙΓΡΑΦΗ / ΣΧΟΛΙΑ</Text><TextInput style={[styles.input, styles.textArea]} value={description} onChangeText={setDescription} multiline /></View>
                
                <View style={styles.buttonRow}>
                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                        <Text style={styles.saveBtnText}>{editingId ? 'ΕΝΗΜΕΡΩΣΗ' : 'ΑΠΟΘΗΚΕΥΣΗ'}</Text>
                    </TouchableOpacity>
                    {editingId && (
                        <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}><Text style={styles.cancelText}>ΑΚΥΡΩΣΗ</Text></TouchableOpacity>
                    )}
                </View>
            </View>

            <View style={styles.listSection}>
                <Text style={styles.listTitle}>ΛΙΣΤΑ ΑΣΘΕΝΩΝ</Text>
                <View style={styles.headerRow}>
                    <Text style={[styles.headerText, styles.idCol]}>ID</Text>
                    <Text style={[styles.headerText, styles.nameCol]}>ΟΝΟΜΑΤΕΠΩΝΥΜΟ</Text>
                    <Text style={[styles.headerText, styles.amkaCol]}>ΑΜΚΑ</Text>
                    <Text style={[styles.headerText, styles.actionCol]}>ΕΝΕΡΓΕΙΕΣ</Text>
                </View>
                <FlatList data={patients} renderItem={renderItem} keyExtractor={item => item.id.toString()} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000', padding: 40 },
    title: { color: '#fff', fontSize: 32, fontWeight: 'bold', marginBottom: 30 },
    formContainer: { backgroundColor: '#0a0a0a', padding: 20, borderRadius: 8, borderWidth: 1, borderColor: '#222' },
    row: { flexDirection: 'row', marginBottom: 15 },
    field: { flex: 1, marginRight: 15 },
    label: { color: '#888', fontSize: 12, marginBottom: 5, fontWeight: 'bold' },
    input: { backgroundColor: '#1a1a1a', borderRadius: 4, height: 45, color: '#fff', paddingHorizontal: 15, borderWidth: 1, borderColor: '#333' },
    textArea: { height: 80, textAlignVertical: 'top', paddingTop: 10 },
    buttonRow: { flexDirection: 'row', marginTop: 10 },
    saveBtn: { backgroundColor: '#107C10', paddingHorizontal: 40, height: 50, borderRadius: 4, justifyContent: 'center', marginRight: 15 },
    saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    cancelBtn: { backgroundColor: '#333', paddingHorizontal: 20, height: 50, borderRadius: 4, justifyContent: 'center' },
    cancelText: { color: '#fff' },
    listSection: { flex: 1, marginTop: 40 },
    listTitle: { color: '#107C10', fontWeight: 'bold', marginBottom: 15 },
    headerRow: { flexDirection: 'row', backgroundColor: '#111', padding: 15, borderBottomWidth: 2, borderBottomColor: '#107C10' },
    headerText: { color: '#107C10', fontWeight: 'bold' },
    tableRow: { flexDirection: 'row', padding: 15, borderBottomWidth: 1, borderBottomColor: '#222', alignItems: 'center' },
    cellText: { color: '#fff' },
    idCol: { width: 50 },
    nameCol: { flex: 1 },
    amkaCol: { width: 120 },
    actionCol: { width: 100, flexDirection: 'row', justifyContent: 'flex-end' },
    actionBtn: { marginLeft: 15 }
});

export default NewPatientScreen;
