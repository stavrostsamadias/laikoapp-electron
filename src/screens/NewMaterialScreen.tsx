import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, FlatList } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getDBConnection } from '../services/DatabaseService';

const NewMaterialScreen = () => {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [comments, setComments] = useState('');
    const [materials, setMaterials] = useState<any[]>([]);
    const [filteredSuggestions, setFilteredSuggestions] = useState<any[]>([]);
    const [editingId, setEditingId] = useState<number | null>(null);

    useEffect(() => {
        loadMaterials();
    }, []);

    const loadMaterials = async () => {
        try {
            const db = await getDBConnection();
            const results = await db.executeSql('SELECT * FROM Materials ORDER BY id DESC');
            const items = [];
            for (let i = 0; i < results[0].rows.length; i++) {
                items.push(results[0].rows.item(i));
            }
            setMaterials(items);
        } catch (e) {
            console.error(e);
        }
    };

    const handleNameChange = (text: string) => {
        setName(text);
        if (text.trim().length > 0) {
            const matches = materials.filter(m => 
                m.name.toLowerCase().includes(text.toLowerCase())
            );
            setFilteredSuggestions(matches);
        } else {
            setFilteredSuggestions([]);
        }
    };

    const handleSave = async () => {
        if (!name.trim()) {
            Alert.alert('Σφάλμα', 'Παρακαλώ εισάγετε περιγραφή υλικού.');
            return;
        }

        try {
            const db = await getDBConnection();
            if (editingId) {
                await db.executeSql('UPDATE Materials SET name = ?, comments = ? WHERE id = ?', [name.trim(), comments.trim(), editingId]);
                Alert.alert('Επιτυχία', 'Το υλικό ενημερώθηκε!');
            } else {
                await db.executeSql('INSERT INTO Materials (name, comments) VALUES (?, ?)', [name.trim(), comments.trim()]);
                Alert.alert('Επιτυχία', 'Το υλικό αποθηκεύτηκε!');
            }
            resetForm();
            loadMaterials();
        } catch (e) {
            console.error(e);
            Alert.alert('Σφάλμα', 'Το υλικό υπάρχει ήδη.');
        }
    };

    const resetForm = () => {
        setName('');
        setComments('');
        setEditingId(null);
        setFilteredSuggestions([]);
    };

    const handleEdit = (mat: any) => {
        setName(mat.name);
        setComments(mat.comments || '');
        setEditingId(mat.id);
        setFilteredSuggestions([]);
    };

    const handleDelete = (id: number) => {
        Alert.alert(
            'Επιβεβαίωση',
            'Θέλετε να διαγράψετε αυτό το υλικό;',
            [
                { text: 'Όχι' },
                { 
                    text: 'Ναι', 
                    onPress: async () => {
                        try {
                            const db = await getDBConnection();
                            await db.executeSql('DELETE FROM Materials WHERE id = ?', [id]);
                            loadMaterials();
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
            <View style={styles.idCell}><Text style={styles.cellText}>{item.id}</Text></View>
            <View style={styles.nameCell}><Text style={styles.cellText}>{item.name}</Text></View>
            <View style={styles.commentCell}><Text style={styles.cellText}>{item.comments}</Text></View>
            <View style={styles.actionCell}>
                <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionBtn}>
                    <Text>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionBtn}>
                    <Text style={{color: '#ff4444'}}>🗑️</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{editingId ? 'Επεξεργασία Υλικού' : 'Δημιουργία Υλικού'}</Text>
            
            <View style={styles.form}>
                <View style={styles.fieldGroup}>
                    <Text style={styles.label}>ΠΕΡΙΓΡΑΦΗ ΥΛΙΚΟΥ</Text>
                    <TextInput 
                        style={styles.input}
                        value={name}
                        onChangeText={handleNameChange}
                        placeholder="Πληκτρολογήστε περιγραφή..."
                        placeholderTextColor="#666"
                    />
                    {filteredSuggestions.length > 0 && !editingId && (
                        <View style={styles.suggestions}>
                            {filteredSuggestions.map((s, i) => (
                                <TouchableOpacity key={i} style={styles.suggestionItem} onPress={() => { setName(s.name); setFilteredSuggestions([]); }}>
                                    <Text style={styles.suggestionText}>AUTO: {s.name}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                <View style={styles.fieldGroup}>
                    <Text style={styles.label}>ΣΧΟΛΙΑ / ΠΑΡΑΤΗΡΗΣΕΙΣ</Text>
                    <TextInput 
                        style={[styles.input, styles.textArea]}
                        value={comments}
                        onChangeText={setComments}
                        placeholder="Πρόσθετα σχόλια..."
                        placeholderTextColor="#666"
                        multiline
                    />
                </View>

                <View style={styles.buttonRow}>
                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                        <Text style={styles.saveBtnText}>{editingId ? 'ΕΝΗΜΕΡΩΣΗ' : 'ΑΠΟΘΗΚΕΥΣΗ'}</Text>
                    </TouchableOpacity>
                    {editingId && (
                        <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}>
                            <Text style={styles.cancelBtnText}>ΑΚΥΡΩΣΗ</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <View style={styles.tableSection}>
                <Text style={styles.tableHeader}>ΥΠΑΡΧΟΝΤΑ ΥΛΙΚΑ</Text>
                <View style={styles.headerRow}>
                    <Text style={[styles.headerText, styles.idCell]}>ID</Text>
                    <Text style={[styles.headerText, styles.nameCell]}>ΥΛΙΚΟ</Text>
                    <Text style={[styles.headerText, styles.commentCell]}>ΣΧΟΛΙΑ</Text>
                    <Text style={[styles.headerText, styles.actionCell]}>ΕΝΕΡΓΕΙΕΣ</Text>
                </View>
                <FlatList 
                    data={materials}
                    renderItem={renderItem}
                    keyExtractor={item => item.id.toString()}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000', padding: 60 },
    title: { color: '#fff', fontSize: 32, fontWeight: 'bold', marginBottom: 40 },
    form: { maxWidth: 600, zIndex: 10 },
    fieldGroup: { marginBottom: 20 },
    label: { color: '#aaa', fontSize: 14, marginBottom: 10, fontWeight: '600' },
    input: {
        backgroundColor: '#1a1a1a',
        borderRadius: 4,
        height: 50,
        paddingHorizontal: 20,
        color: '#fff',
        borderWidth: 1,
        borderColor: '#333',
    },
    textArea: { height: 80, paddingTop: 12, textAlignVertical: 'top' },
    suggestions: {
        backgroundColor: '#111',
        borderWidth: 1,
        borderColor: '#107C10',
        marginTop: 2,
        borderRadius: 4,
    },
    suggestionItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#222' },
    suggestionText: { color: '#107C10', fontWeight: 'bold' },
    buttonRow: { flexDirection: 'row', marginTop: 10 },
    saveBtn: { backgroundColor: '#107C10', paddingHorizontal: 30, height: 50, borderRadius: 4, justifyContent: 'center', marginRight: 10 },
    saveBtnText: { color: '#fff', fontWeight: 'bold' },
    cancelBtn: { backgroundColor: '#333', paddingHorizontal: 30, height: 50, borderRadius: 4, justifyContent: 'center' },
    cancelBtnText: { color: '#fff' },
    tableSection: { flex: 1, marginTop: 50 },
    tableHeader: { color: '#888', fontSize: 12, fontWeight: 'bold', marginBottom: 15 },
    headerRow: { flexDirection: 'row', backgroundColor: '#111', padding: 15, borderBottomWidth: 2, borderBottomColor: '#107C10' },
    headerText: { color: '#107C10', fontWeight: 'bold', fontSize: 12 },
    tableRow: { flexDirection: 'row', padding: 15, borderBottomWidth: 1, borderBottomColor: '#222', alignItems: 'center' },
    cellText: { color: '#fff' },
    idCell: { width: 60 },
    nameCell: { flex: 2 },
    commentCell: { flex: 1, marginHorizontal: 10 },
    actionCell: { width: 100, flexDirection: 'row', justifyContent: 'flex-end' },
    actionBtn: { marginLeft: 15 }
});

export default NewMaterialScreen;
