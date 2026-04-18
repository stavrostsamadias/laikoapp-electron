import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, FlatList, ScrollView, Image } from 'react-native';
import { getDBConnection } from '../services/DatabaseService';

interface DynamicFormProps {
    menuId: number;
}

const DynamicFormScreen = ({ menuId }: DynamicFormProps) => {
    const [fields, setFields] = useState<any[]>([]);
    const [formData, setFormData] = useState<any>({});
    const [records, setRecords] = useState<any[]>([]);
    const [menuTitle, setMenuTitle] = useState('');
    const [isEditing, setIsEditing] = useState<number | null>(null);

    useEffect(() => {
        loadMetadata();
        loadRecords();
    }, [menuId]);

    const loadMetadata = async () => {
        try {
            const db = await getDBConnection();
            const menuRes = await db.executeSql('SELECT title FROM AppMenus WHERE id = ?', [menuId]);
            if (menuRes[0].rows.length > 0) setMenuTitle(menuRes[0].rows.item(0).title);

            const fieldsRes = await db.executeSql('SELECT * FROM AppFields WHERE menu_id = ?', [menuId]);
            const items = [];
            for (let i = 0; i < fieldsRes[0].rows.length; i++) {
                items.push(fieldsRes[0].rows.item(i));
            }
            setFields(items);
        } catch (e) { console.error(e); }
    };

    const loadRecords = async () => {
        try {
            const db = await getDBConnection();
            // Complex join to get all field data flattened per record_id
            const res = await db.executeSql(`
                SELECT record_id, field_id, value 
                FROM AppData 
                WHERE field_id IN (SELECT id FROM AppFields WHERE menu_id = ?)
                ORDER BY record_id DESC
            `, [menuId]);
            
            const grouped: any = {};
            for (let i = 0; i < res[0].rows.length; i++) {
                const item = res[0].rows.item(i);
                if (!grouped[item.record_id]) grouped[item.record_id] = { record_id: item.record_id };
                grouped[item.record_id][item.field_id] = item.value;
            }
            setRecords(Object.values(grouped));
        } catch (e) { console.error(e); }
    };

    const handleSave = async () => {
        try {
            const db = await getDBConnection();
            let recordId = isEditing;
            
            if (!recordId) {
                const maxIdRes = await db.executeSql('SELECT MAX(record_id) as maxId FROM AppData');
                recordId = (maxIdRes[0].rows.item(0).maxId || 0) + 1;
            } else {
                // Delete old data for this record to overwrite
                await db.executeSql('DELETE FROM AppData WHERE record_id = ?', [recordId]);
            }

            for (const field of fields) {
                await db.executeSql(
                    'INSERT INTO AppData (field_id, record_id, value) VALUES (?, ?, ?)',
                    [field.id, recordId, formData[field.id] || '']
                );
            }

            Alert.alert('Επιτυχία', 'Η εγγραφή αποθηκεύτηκε!');
            setFormData({});
            setIsEditing(null);
            loadRecords();
        } catch (e) { console.error(e); }
    };

    const handleEdit = (record: any) => {
        setIsEditing(record.record_id);
        const newFormData: any = {};
        fields.forEach(f => {
            newFormData[f.id] = record[f.id];
        });
        setFormData(newFormData);
    };

    const handleDelete = (recordId: number) => {
        Alert.alert('Επιβεβαίωση', 'Διαγραφή εγγραφής;', [
            { text: 'Όχι' },
            { text: 'Ναι', onPress: async () => {
                const db = await getDBConnection();
                await db.executeSql('DELETE FROM AppData WHERE record_id = ?', [recordId]);
                loadRecords();
            }}
        ]);
    };

    const renderField = (field: any) => {
        return (
            <View key={field.id} style={styles.fieldGroup}>
                <Text style={styles.label}>{field.label.toUpperCase()}</Text>
                {field.type === 'textarea' ? (
                    <TextInput 
                        style={[styles.input, styles.textArea]} 
                        multiline 
                        value={formData[field.id]} 
                        onChangeText={(t) => setFormData({...formData, [field.id]: t})}
                    />
                ) : (
                    <TextInput 
                        style={styles.input} 
                        keyboardType={field.type === 'number' ? 'numeric' : 'default'}
                        value={formData[field.id]} 
                        onChangeText={(t) => setFormData({...formData, [field.id]: t})}
                        placeholder={field.type === 'date' ? 'YYYY-MM-DD' : ''}
                        placeholderTextColor="#444"
                    />
                )}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{menuTitle}</Text>
            
            <View style={styles.form}>
                {fields.length === 0 && <Text style={styles.emptyText}>Δεν έχουν οριστεί πεδία για αυτό το μενού. Πηγαίνετε στα Settings για παραμετροποίηση.</Text>}
                {fields.map(renderField)}
                {fields.length > 0 && (
                    <View style={styles.btnRow}>
                        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                            <Text style={styles.saveBtnText}>{isEditing ? 'ΕΝΗΜΕΡΩΣΗ' : 'ΑΠΟΘΗΚΕΥΣΗ'}</Text>
                        </TouchableOpacity>
                        {isEditing && (
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => { setIsEditing(null); setFormData({}); }}>
                                <Text style={styles.cancelText}>ΑΚΥΡΩΣΗ</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </View>

            <View style={styles.listSection}>
                <Text style={styles.listTitle}>ΚΑΤΑΧΩΡΗΣΕΙΣ</Text>
                <FlatList 
                    data={records}
                    keyExtractor={item => item.record_id.toString()}
                    renderItem={({ item }) => (
                        <View style={styles.recordRow}>
                            <View style={styles.recordData}>
                                {fields.slice(0, 3).map(f => (
                                    <View key={f.id} style={styles.dataCol}>
                                        <Text style={styles.dataLabel}>{f.label}</Text>
                                        <Text style={styles.dataValue} numberOfLines={1}>{item[f.id] || '-'}</Text>
                                    </View>
                                ))}
                            </View>
                            <View style={styles.actions}>
                                <TouchableOpacity onPress={() => handleEdit(item)}><Text>✏️</Text></TouchableOpacity>
                                <TouchableOpacity onPress={() => handleDelete(item.record_id)} style={styles.ml15}><Text>🗑️</Text></TouchableOpacity>
                            </View>
                        </View>
                    )}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000', padding: 60 },
    title: { color: '#fff', fontSize: 32, fontWeight: 'bold', marginBottom: 40 },
    form: { maxWidth: 800 },
    fieldGroup: { marginBottom: 20 },
    label: { color: '#888', fontSize: 12, fontWeight: 'bold', marginBottom: 8 },
    input: { backgroundColor: '#111', borderRadius: 4, height: 48, paddingHorizontal: 15, color: '#fff', borderWidth: 1, borderColor: '#222' },
    textArea: { height: 100, textAlignVertical: 'top', paddingTop: 10 },
    btnRow: { flexDirection: 'row', marginTop: 10 },
    saveBtn: { backgroundColor: '#0078D4', paddingHorizontal: 40, height: 50, borderRadius: 4, justifyContent: 'center', marginRight: 15 },
    saveBtnText: { color: '#fff', fontWeight: 'bold' },
    cancelBtn: { justifyContent: 'center' },
    cancelText: { color: '#888' },
    emptyText: { color: '#444', fontStyle: 'italic' },
    listSection: { flex: 1, marginTop: 50 },
    listTitle: { color: '#0078D4', fontWeight: 'bold', marginBottom: 20 },
    recordRow: { flexDirection: 'row', backgroundColor: '#0a0a0a', padding: 20, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#111', alignItems: 'center' },
    recordData: { flex: 1, flexDirection: 'row' },
    dataCol: { flex: 1, marginRight: 20 },
    dataLabel: { color: '#444', fontSize: 10, fontWeight: 'bold', marginBottom: 4 },
    dataValue: { color: '#ccc', fontSize: 13 },
    actions: { flexDirection: 'row' },
    ml15: { marginLeft: 15 }
});

export default DynamicFormScreen;
