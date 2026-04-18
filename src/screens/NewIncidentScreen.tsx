import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, FlatList } from 'react-native';
import { getDBConnection } from '../services/DatabaseService';

const NewIncidentScreen = () => {
  // Data lists
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [techs, setTechs] = useState<any[]>([]);
  const [procs, setProcs] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);

  // Search/Autocomplete State
  const [queryPatient, setQueryPatient] = useState('');
  const [filteredPatients, setFilteredPatients] = useState<any[]>([]);
  const [queryProc, setQueryProc] = useState('');
  const [filteredProcs, setFilteredProcs] = useState<any[]>([]);
  const [queryDoctor, setQueryDoctor] = useState('');
  const [filteredDoctors, setFilteredDoctors] = useState<any[]>([]);
  const [queryTech, setQueryTech] = useState('');
  const [filteredTechs, setFilteredTechs] = useState<any[]>([]);
  const [queryMaterial, setQueryMaterial] = useState('');
  const [filteredMaterials, setFilteredMaterials] = useState<any[]>([]);

  // Form State
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [amka, setAmka] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [procId, setProcId] = useState('');
  const [materialIds, setMaterialIds] = useState<string[]>([]);
  const [radTime, setRadTime] = useState('');
  const [radDose, setRadDose] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [techId, setTechId] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const db = await getDBConnection();
      const p = await db.executeSql('SELECT * FROM Patients');
      const d = await db.executeSql('SELECT * FROM Doctors');
      const t = await db.executeSql('SELECT * FROM Technologists');
      const pr = await db.executeSql('SELECT * FROM Procedures');
      const m = await db.executeSql('SELECT * FROM Materials');

      const extractRows = (res: any) => {
        const rows = [];
        for (let i = 0; i < res[0].rows.length; i++) rows.push(res[0].rows.item(i));
        return rows;
      };

      setPatients(extractRows(p));
      setDoctors(extractRows(d));
      setTechs(extractRows(t));
      setProcs(extractRows(pr));
      setMaterials(extractRows(m));
    } catch (e) { console.error(e); }
  };

  const handleSearchPatient = (text: string) => {
    setQueryPatient(text);
    if (!text.trim()) { setFilteredPatients([]); return; }
    const matches = patients.filter(p => 
        p.amka.includes(text) || 
        p.lastname.toLowerCase().includes(text.toLowerCase()) ||
        p.firstname.toLowerCase().includes(text.toLowerCase())
    );
    setFilteredPatients(matches);
  };

  const selectPatient = (p: any) => {
    setSelectedPatientId(p.id.toString());
    setFirstName(p.firstname);
    setLastName(p.lastname);
    setAmka(p.amka);
    setHeight(p.height || '');
    setWeight(p.weight || '');
    setQueryPatient(`${p.lastname} ${p.firstname} (${p.amka})`);
    setFilteredPatients([]);
  };

  const handleSearchProc = (text: string) => {
    setQueryProc(text);
    if (!text.trim()) { setFilteredProcs([]); return; }
    const matches = procs.filter(p => p.name.toLowerCase().includes(text.toLowerCase()));
    setFilteredProcs(matches);
  };

  const selectProc = (p: any) => {
    setProcId(p.id.toString());
    setQueryProc(p.name);
    setFilteredProcs([]);
  };

  const handleSearchDoctor = (text: string) => {
    setQueryDoctor(text);
    if (!text.trim()) { setFilteredDoctors([]); return; }
    const matches = doctors.filter(d => 
        d.lastname.toLowerCase().includes(text.toLowerCase()) ||
        d.firstname.toLowerCase().includes(text.toLowerCase())
    );
    setFilteredDoctors(matches);
  };

  const selectDoctor = (d: any) => {
    setDoctorId(d.id.toString());
    setQueryDoctor(`${d.lastname} ${d.firstname}`);
    setFilteredDoctors([]);
  };

  const handleSearchTech = (text: string) => {
    setQueryTech(text);
    if (!text.trim()) { setFilteredTechs([]); return; }
    const matches = techs.filter(t => 
        t.lastname.toLowerCase().includes(text.toLowerCase()) ||
        t.firstname.toLowerCase().includes(text.toLowerCase())
    );
    setFilteredTechs(matches);
  };

  const selectTech = (t: any) => {
    setTechId(t.id.toString());
    setQueryTech(`${t.lastname} ${t.firstname}`);
    setFilteredTechs([]);
  };

  const handleSearchMaterial = (text: string) => {
    setQueryMaterial(text);
    if (!text.trim()) { setFilteredMaterials([]); return; }
    const matches = materials.filter(m => m.name.toLowerCase().includes(text.toLowerCase()));
    setFilteredMaterials(matches);
  };

  const toggleMaterial = (m: any) => {
    const id = m.id.toString();
    if (materialIds.includes(id)) {
      setMaterialIds(materialIds.filter(mid => mid !== id));
    } else {
      setMaterialIds([...materialIds, id]);
    }
    setQueryMaterial('');
    setFilteredMaterials([]);
  };

  const handleSave = async () => {
    if (!selectedPatientId) {
      Alert.alert('Προσοχή', 'Η επιλογή Ασθενή (ΑΜΚΑ) είναι ΥΠΟΧΡΕΩΤΙΚΗ.');
      return;
    }

    // Verify AMKA/Name Integrity (Double Check)
    const patient = patients.find(p => p.id.toString() === selectedPatientId);
    if (patient && (patient.firstname !== firstName || patient.lastname !== lastName || patient.amka !== amka)) {
        Alert.alert(
            'Σφάλμα Ακεραιότητας', 
            `Τα στοιχεία (Όνομα/Επώνυμο) δεν ταιριάζουν με το επιλεγμένο ΑΜΚΑ (${patient.amka}). Παρακαλώ χρησιμοποιήστε την αυτόματη συμπλήρωση.`
        );
        return;
    }
    
    if (!procId || !doctorId || !techId) {
      Alert.alert('Προσοχή', 'Παρακαλώ επιλέξτε Επέμβαση, Γιατρό και Τεχνολόγο από τις λίστες.');
      return;
    }

    try {
      const db = await getDBConnection();
      await db.executeSql(
        `INSERT INTO Incidents (
          patient_id, doctor_id, tech_id, proc_id, incident_date, 
          time_start, time_end, radiation_dose, radiation_time, 
          height, weight, materials_used
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          selectedPatientId, doctorId, techId, procId, date,
          startTime, endTime, radDose, radTime,
          height, weight, materialIds.join(', ')
        ]
      );
      Alert.alert('Επιτυχία', 'Το περιστατικό καταχωρήθηκε επιτυχώς! Ο ασθενής συνδέθηκε σωστά στο ιστορικό του.');
      resetForm();
    } catch (e) {
      console.error(e);
      Alert.alert('Σφάλμα', 'Αποτυχία καταχώρησης περιστατικού.');
    }
  };

  const resetForm = () => {
    setSelectedPatientId('');
    setFirstName(''); setLastName(''); setAmka(''); setHeight(''); setWeight('');
    setStartTime(''); setEndTime(''); setProcId(''); setMaterialIds([]);
    setRadTime(''); setRadDose(''); setDoctorId(''); setTechId('');
    setQueryPatient(''); setQueryProc(''); setQueryDoctor(''); setQueryTech('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Νέο Περιστατικό (Autocomplete)</Text>

      {/* 1. Στοιχεία Ασθενή */}
      <View style={[styles.section, { zIndex: 100 }]}>
        <Text style={styles.sectionTitle}>1. Στοιχεία Ασθενή</Text>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>ΑΝΑΖΗΤΗΣΗ ΑΣΘΕΝΗ (ΟΝΟΜΑ / ΑΜΚΑ) *</Text>
          <TextInput 
            style={styles.input} 
            value={queryPatient} 
            onChangeText={handleSearchPatient}
            placeholder="Πληκτρολογήστε για αναζήτηση..."
            placeholderTextColor="#666"
          />
          {filteredPatients.length > 0 && (
            <View style={styles.autocompleteList}>
              {filteredPatients.map(p => (
                <TouchableOpacity key={p.id} style={styles.listItem} onPress={() => selectPatient(p)}>
                  <Text style={styles.listText}>{p.lastname} {p.firstname} - {p.amka}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.row}>
          <View style={[styles.fieldGroup, { flex: 2, marginRight: 10 }]}>
            <Text style={styles.label}>ΑΜΚΑ</Text>
            <TextInput style={[styles.input, styles.disabledInput]} value={amka} editable={false} />
          </View>
          <View style={[styles.fieldGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>ΥΨΟΣ</Text>
            <TextInput style={styles.input} value={height} onChangeText={setHeight} keyboardType="numeric" placeholder="cm" />
          </View>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>ΒΑΡΟΣ</Text>
            <TextInput style={styles.input} value={weight} onChangeText={setWeight} keyboardType="numeric" placeholder="kg" />
          </View>
        </View>
      </View>

      {/* 2. Λεπτομέρειες Περιστατικού */}
      <View style={[styles.section, { zIndex: 90 }]}>
        <Text style={styles.sectionTitle}>2. Λεπτομέρειες Περιστατικού</Text>
        <View style={styles.row}>
          <View style={[styles.fieldGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>ΗΜΕΡΟΜΗΝΙΑ</Text>
            <TextInput style={styles.input} value={date} onChangeText={setDate} />
          </View>
          <View style={[styles.fieldGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>ΩΡΑ ΕΝΑΡΞΗΣ</Text>
            <TextInput style={styles.input} value={startTime} onChangeText={setStartTime} placeholder="HH:MM" />
          </View>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>ΩΡΑ ΛΗΞΗΣ</Text>
            <TextInput style={styles.input} value={endTime} onChangeText={setEndTime} placeholder="HH:MM" />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>ΤΥΠΟΣ ΕΠΕΜΒΑΣΗΣ *</Text>
          <TextInput 
            style={styles.input} 
            value={queryProc} 
            onChangeText={handleSearchProc}
            placeholder="Αναζήτηση επέμβασης..."
            placeholderTextColor="#666"
          />
          {filteredProcs.length > 0 && (
            <View style={styles.autocompleteList}>
              {filteredProcs.map(p => (
                <TouchableOpacity key={p.id} style={styles.listItem} onPress={() => selectProc(p)}>
                  <Text style={styles.listText}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Multi-Material Selection */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>ΥΛΙΚΑ (ΕΠΙΛΟΓΗ ΠΟΛΛΑΠΛΩΝ)</Text>
          <TextInput 
            style={styles.input} 
            value={queryMaterial} 
            onChangeText={handleSearchMaterial}
            placeholder="Αναζήτηση υλικού..."
            placeholderTextColor="#666"
          />
          {filteredMaterials.length > 0 && (
            <View style={styles.autocompleteList}>
              {filteredMaterials.map(m => (
                <TouchableOpacity key={m.id} style={styles.listItem} onPress={() => toggleMaterial(m)}>
                  <Text style={styles.listText}>{m.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          
          <View style={styles.selectedMaterialsList}>
            {materialIds.map(id => {
                const mat = materials.find(m => m.id.toString() === id);
                return mat ? (
                    <View key={id} style={styles.materialTag}>
                        <Text style={styles.materialTagText}>{mat.name}</Text>
                        <TouchableOpacity onPress={() => toggleMaterial(mat)}>
                            <Text style={styles.removeTag}>✕</Text>
                        </TouchableOpacity>
                    </View>
                ) : null;
            })}
          </View>
        </View>

        <View style={styles.row}>
            <View style={[styles.fieldGroup, { flex: 1, marginRight: 10 }]}>
                <Text style={styles.label}>ΧΡΟΝΟΣ ΑΚΤΙΝΟΣΚΟΠΗΣΗΣ</Text>
                <TextInput style={styles.input} value={radTime} onChangeText={setRadTime} placeholder="π.χ. 12:30" />
            </View>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.label}>ΔΟΣΗ (Dose)</Text>
                <TextInput style={styles.input} value={radDose} onChangeText={setRadDose} placeholder="mGy" />
            </View>
        </View>
      </View>

      {/* 3. Προσωπικό */}
      <View style={[styles.section, { zIndex: 80 }]}>
        <Text style={styles.sectionTitle}>3. Προσωπικό</Text>
        <View style={styles.row}>
          <View style={[styles.fieldGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>ΓΙΑΤΡΟΣ *</Text>
            <TextInput 
                style={styles.input} 
                value={queryDoctor} 
                onChangeText={handleSearchDoctor}
                placeholder="Αναζήτηση γιατρού..."
                placeholderTextColor="#666"
            />
            {filteredDoctors.length > 0 && (
                <View style={[styles.autocompleteList, { position: 'absolute', top: 65, left: 0, right: 0 }]}>
                {filteredDoctors.map(d => (
                    <TouchableOpacity key={d.id} style={styles.listItem} onPress={() => selectDoctor(d)}>
                    <Text style={styles.listText}>{d.lastname} {d.firstname}</Text>
                    </TouchableOpacity>
                ))}
                </View>
            )}
          </View>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>ΤΕΧΝΟΛΟΓΟΣ *</Text>
            <TextInput 
                style={styles.input} 
                value={queryTech} 
                onChangeText={handleSearchTech}
                placeholder="Αναζήτηση τεχνολόγου..."
                placeholderTextColor="#666"
            />
            {filteredTechs.length > 0 && (
                <View style={[styles.autocompleteList, { position: 'absolute', top: 65, left: 0, right: 0 }]}>
                {filteredTechs.map(t => (
                    <TouchableOpacity key={t.id} style={styles.listItem} onPress={() => selectTech(t)}>
                    <Text style={styles.listText}>{t.lastname} {t.firstname}</Text>
                    </TouchableOpacity>
                ))}
                </View>
            )}
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>ΚΑΤΑΧΩΡΗΣΗ ΠΕΡΙΣΤΑΤΙΚΟΥ</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 40, paddingBottom: 200 },
  title: { color: '#fff', fontSize: 32, fontWeight: 'bold', marginBottom: 30 },
  section: { backgroundColor: '#0a0a0a', padding: 25, borderRadius: 8, marginBottom: 25, borderWidth: 1, borderColor: '#1a1a1a' },
  sectionTitle: { color: '#107C10', fontSize: 18, fontWeight: 'bold', marginBottom: 20, letterSpacing: 1 },
  fieldGroup: { marginBottom: 20, position: 'relative' },
  label: { color: '#888', fontSize: 11, fontWeight: 'bold', marginBottom: 8, letterSpacing: 0.5 },
  input: { backgroundColor: '#1a1a1a', borderRadius: 4, height: 45, paddingHorizontal: 15, color: '#fff', borderWidth: 1, borderColor: '#333' },
  disabledInput: { color: '#666', backgroundColor: '#050505' },
  autocompleteList: { backgroundColor: '#111', borderRadius: 4, borderWidth: 1, borderColor: '#107C10', marginTop: 2 },
  listItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#222' },
  listText: { color: '#107C10', fontWeight: 'bold', fontSize: 13 },
  row: { flexDirection: 'row' },
  saveBtn: { backgroundColor: '#107C10', height: 60, borderRadius: 4, justifyContent: 'center', alignItems: 'center', elevation: 4 },
  saveBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
  selectedMaterialsList: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  materialTag: { backgroundColor: '#107C10', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', marginRight: 10, marginBottom: 10 },
  materialTagText: { color: '#fff', fontSize: 13, fontWeight: 'bold', marginRight: 8 },
  removeTag: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});

export default NewIncidentScreen;
