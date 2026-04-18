import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, FlatList } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getDBConnection } from '../services/DatabaseService';

const NewTechScreen = () => {
  const { user } = useAuth();
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [techs, setTechs] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    loadTechs();
  }, []);

  const loadTechs = async () => {
    try {
      const db = await getDBConnection();
      const results = await db.executeSql('SELECT id, firstname, lastname FROM Technologists ORDER BY lastname ASC');
      const items = [];
      for (let i = 0; i < results[0].rows.length; i++) {
        items.push(results[0].rows.item(i));
      }
      setTechs(items);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async () => {
    if (!firstname.trim() || !lastname.trim()) {
      Alert.alert('Error', 'Παρακαλώ συμπληρώστε Όνομα και Επώνυμο του τεχνολόγου.');
      return;
    }

    try {
      const db = await getDBConnection();
      if (editingId) {
        // Update existing
        await db.executeSql(
          'UPDATE Technologists SET firstname = ?, lastname = ? WHERE id = ?',
          [firstname.trim(), lastname.trim(), editingId]
        );
        Alert.alert('Success', 'Τα στοιχεία του τεχνολόγου ενημερώθηκαν!');
      } else {
        // Insert new
        await db.executeSql(
          'INSERT INTO Technologists (firstname, lastname) VALUES (?, ?)',
          [firstname.trim(), lastname.trim()]
        );
        Alert.alert('Success', 'Ο τεχνολόγος αποθηκεύτηκε επιτυχώς!');
      }
      
      resetForm();
      loadTechs();
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Αποτυχία αποθήκευσης. Πιθανώς ο τεχνολόγος υπάρχει ήδη.');
    }
  };

  const resetForm = () => {
    setFirstname('');
    setLastname('');
    setEditingId(null);
  };

  const handleEdit = (tech: any) => {
    setFirstname(tech.firstname);
    setLastname(tech.lastname);
    setEditingId(tech.id);
  };

  const handleDelete = (id: number) => {
    Alert.alert(
      'Επιβεβαίωση Διαγραφής',
      'Είστε σίγουροι ότι θέλετε να διαγράψετε αυτόν τον τεχνολόγο;',
      [
        { text: 'Ακύρωση', style: 'cancel' },
        { 
          text: 'Διαγραφή', 
          style: 'destructive',
          onPress: async () => {
            try {
              const db = await getDBConnection();
              await db.executeSql('DELETE FROM Technologists WHERE id = ?', [id]);
              loadTechs();
            } catch (e) {
              console.error(e);
              Alert.alert('Σφάλμα', 'Δεν είναι δυνατή η διαγραφή. Ίσως ο τεχνολόγος συνδέεται με κάποιο περιστατικό.');
            }
          }
        }
      ]
    );
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.tableRow}>
      <View style={styles.idCell}>
        <Text style={styles.cell}>{item.id}</Text>
      </View>
      <View style={styles.nameCell}>
        <Text style={styles.cell}>{item.lastname} {item.firstname}</Text>
      </View>
      <View style={styles.actionCell}>
        <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionBtn}>
            <Text style={styles.editIcon}>✏️</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionBtn}>
            <Text style={styles.deleteIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{editingId ? 'Επεξεργασία Τεχνολόγου' : 'Δημιουργία Τεχνολόγου'}</Text>
      <View style={styles.form}>
        <View style={styles.fieldGroup}>
            <Text style={styles.label}>ΟΝΟΜΑ ΤΕΧΝΟΛΟΓΟΥ</Text>
            <TextInput 
                style={styles.input} 
                value={firstname} 
                onChangeText={setFirstname} 
                placeholder="π.χ. ΙΩΑΝΝΗΣ"
                placeholderTextColor="#666"
            />
        </View>
        <View style={styles.fieldGroup}>
            <Text style={styles.label}>ΕΠΩΝΥΜΟ ΤΕΧΝΟΛΟΓΟΥ</Text>
            <TextInput 
                style={styles.input} 
                value={lastname} 
                onChangeText={setLastname} 
                placeholder="π.χ. ΔΗΜΗΤΡΙΟΥ"
                placeholderTextColor="#666"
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

      <View style={styles.tableContainer}>
        <Text style={styles.tableTitle}>ΛΙΣΤΑ ΤΕΧΝΟΛΟΓΩΝ</Text>
        <View style={styles.tableHeader}>
            <Text style={[styles.headerText, styles.idCell]}>ID</Text>
            <Text style={[styles.headerText, styles.nameCell]}>ΟΝΟΜΑΤΕΠΩΝΥΜΟ</Text>
            <Text style={[styles.headerText, styles.actionCell]}>ΕΝΕΡΓΕΙΕΣ</Text>
        </View>
        <FlatList 
            data={techs}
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
  form: { maxWidth: 600 },
  fieldGroup: { marginBottom: 20 },
  label: { color: '#aaa', fontSize: 14, marginBottom: 8, fontWeight: '600' },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 4,
    height: 48,
    paddingHorizontal: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#333',
  },
  buttonRow: { flexDirection: 'row', alignItems: 'center' },
  saveBtn: {
    backgroundColor: '#107C10',
    height: 54,
    paddingHorizontal: 30,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginRight: 10,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  cancelBtn: {
    backgroundColor: '#333',
    height: 54,
    paddingHorizontal: 20,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  cancelBtnText: { color: '#fff', fontSize: 14 },
  tableContainer: { flex: 1, marginTop: 40 },
  tableTitle: { color: '#888', fontSize: 12, fontWeight: 'bold', marginBottom: 15, letterSpacing: 1 },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#111',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#107C10',
  },
  headerText: { color: '#107C10', fontWeight: 'bold', fontSize: 11 },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    alignItems: 'center',
  },
  cell: { color: '#fff', fontSize: 14 },
  idCell: { width: 50 },
  nameCell: { flex: 1 },
  actionCell: { width: 100, flexDirection: 'row', justifyContent: 'flex-end' },
  actionBtn: { marginLeft: 15 },
  editIcon: { fontSize: 16 },
  deleteIcon: { fontSize: 16 },
});

export default NewTechScreen;
