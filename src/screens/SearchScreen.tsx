import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, FlatList } from 'react-native';
import { getDBConnection } from '../services/DatabaseService';

interface SearchProps {
  onNavigate: (screen: string, params?: any) => void;
}

const SearchScreen = ({ onNavigate }: SearchProps) => {
    // Search Criteria
    const [query, setQuery] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [yearFrom, setYearFrom] = useState('');
    const [yearTo, setYearTo] = useState('');
    
    const [results, setResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    const handleSearch = async () => {
        setIsSearching(true);
        try {
            const db = await getDBConnection();
            
            let sql = `
                SELECT 
                    i.id, 
                    i.incident_date, 
                    p.lastname || ' ' || p.firstname as patient_name, 
                    p.amka, 
                    p.personal_number,
                    d.lastname || ' ' || d.lastname as doctor_name,
                    t.lastname || ' ' || t.lastname as tech_name,
                    pr.name as proc_name
                FROM Incidents i
                JOIN Patients p ON i.patient_id = p.id
                LEFT JOIN Doctors d ON i.doctor_id = d.id
                LEFT JOIN Technologists t ON i.tech_id = t.id
                LEFT JOIN Procedures pr ON i.proc_id = pr.id
                WHERE 1=1
            `;
            
            const params: any[] = [];

            if (query.trim()) {
                sql += ` AND (
                    p.firstname LIKE ? OR 
                    p.lastname LIKE ? OR 
                    p.amka LIKE ? OR 
                    p.personal_number LIKE ? OR
                    d.lastname LIKE ? OR
                    t.lastname LIKE ? OR
                    pr.name LIKE ?
                )`;
                const q = `%${query.trim()}%`;
                params.push(q, q, q, q, q, q, q);
            }

            if (dateFrom) {
                sql += " AND i.incident_date >= ?";
                params.push(dateFrom);
            }
            if (dateTo) {
                sql += " AND i.incident_date <= ?";
                params.push(dateTo);
            }

            if (yearFrom) {
                sql += " AND strftime('%Y', i.incident_date) >= ?";
                params.push(yearFrom);
            }
            if (yearTo) {
                sql += " AND strftime('%Y', i.incident_date) <= ?";
                params.push(yearTo);
            }

            sql += " ORDER BY i.incident_date DESC LIMIT 100";
            
            const res = await db.executeSql(sql, params);
            const items = [];
            for (let i = 0; i < res[0].rows.length; i++) {
                items.push(res[0].rows.item(i));
            }
            setResults(items);
        } catch (e) {
            console.error(e);
        } finally {
            setIsSearching(false);
        }
    };

    const renderResult = ({ item }: { item: any }) => (
        <TouchableOpacity 
            style={styles.resultCard}
            onPress={() => onNavigate('NewIncident', { incidentId: item.id })}
        >
            <View style={styles.resultHeader}>
                <Text style={styles.resultDate}>{item.incident_date}</Text>
                <Text style={styles.resultProc}>{item.proc_name}</Text>
            </View>
            <Text style={styles.resultPatient}>{item.patient_name.toUpperCase()}</Text>
            <View style={styles.resultMeta}>
                <Text style={styles.metaText}>AMKA: {item.amka}</Text>
                <Text style={styles.metaText}>Π.Α.: {item.personal_number || '-'}</Text>
            </View>
            <View style={styles.staffRow}>
                <Text style={styles.staffText}>👨‍⚕️ {item.doctor_name}</Text>
                <Text style={styles.staffText}>🛠️ {item.tech_name}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>ΚΑΘΟΛΙΚΗ ΑΝΑΖΗΤΗΣΗ</Text>
            
            <View style={styles.searchBar}>
                <TextInput 
                    style={styles.mainInput}
                    placeholder="Αναζήτηση με Όνομα, ΑΜΚΑ, Π.Α., Γιατρό..."
                    placeholderTextColor="#666"
                    value={query}
                    onChangeText={setQuery}
                    onSubmitEditing={handleSearch}
                />
                <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
                    <Text style={styles.searchBtnText}>ANAZHTHΣH</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.filtersRow}>
                <View style={styles.filterGroup}>
                    <Text style={styles.filterLabel}>ΗΜΕΡΟΜΗΝΙΑ (ΑΠΟ - ΕΩΣ)</Text>
                    <View style={styles.inputPair}>
                        <TextInput style={styles.smallInput} placeholder="YYYY-MM-DD" placeholderTextColor="#444" value={dateFrom} onChangeText={setDateFrom} />
                        <Text style={styles.dash}>-</Text>
                        <TextInput style={styles.smallInput} placeholder="YYYY-MM-DD" placeholderTextColor="#444" value={dateTo} onChangeText={setDateTo} />
                    </View>
                </View>

                <View style={[styles.filterGroup, { marginLeft: 20 }]}>
                    <Text style={styles.filterLabel}>ΕΤΟΣ (ΑΠΟ - ΕΩΣ)</Text>
                    <View style={styles.inputPair}>
                        <TextInput style={styles.smallInput} placeholder="YYYY" placeholderTextColor="#444" value={yearFrom} onChangeText={setYearFrom} maxLength={4} />
                        <Text style={styles.dash}>-</Text>
                        <TextInput style={styles.smallInput} placeholder="YYYY" placeholderTextColor="#444" value={yearTo} onChangeText={setYearTo} maxLength={4} />
                    </View>
                </View>
            </View>

            <View style={styles.resultsContainer}>
                <Text style={styles.resultsCount}>{results.length} ΒΡΕΘΗΚΑΝ</Text>
                <FlatList 
                    data={results}
                    renderItem={renderResult}
                    keyExtractor={item => item.id.toString()}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        !isSearching ? <Text style={styles.emptyText}>Δεν βρέθηκαν αποτελέσματα</Text> : null
                    }
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000', padding: 40 },
    title: { color: '#fff', fontSize: 24, fontWeight: '900', marginBottom: 30, letterSpacing: 2 },
    searchBar: { flexDirection: 'row', marginBottom: 25 },
    mainInput: { flex: 1, backgroundColor: '#111', color: '#fff', padding: 18, borderRadius: 4, fontSize: 16, borderWidth: 1, borderColor: '#222' },
    searchBtn: { backgroundColor: '#107C10', paddingHorizontal: 30, justifyContent: 'center', borderRadius: 4, marginLeft: 15 },
    searchBtnText: { color: '#fff', fontWeight: 'bold' },
    filtersRow: { flexDirection: 'row', marginBottom: 40, backgroundColor: '#0a0a0a', padding: 20, borderRadius: 8, borderWidth: 1, borderColor: '#1a1a1a' },
    filterGroup: { flex: 1 },
    filterLabel: { color: '#666', fontSize: 10, fontWeight: 'bold', marginBottom: 10, letterSpacing: 1 },
    inputPair: { flexDirection: 'row', alignItems: 'center' },
    smallInput: { backgroundColor: '#000', color: '#fff', padding: 10, borderRadius: 4, flex: 1, borderWidth: 1, borderColor: '#222', fontSize: 13 },
    dash: { color: '#444', marginHorizontal: 10 },
    resultsContainer: { flex: 1 },
    resultsCount: { color: '#107C10', fontSize: 11, fontWeight: 'bold', marginBottom: 15 },
    listContent: { paddingBottom: 40 },
    resultCard: { backgroundColor: '#0f0f0f', padding: 20, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#1a1a1a' },
    resultHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    resultDate: { color: '#107C10', fontSize: 12, fontWeight: 'bold' },
    resultProc: { color: '#888', fontSize: 12 },
    resultPatient: { color: '#fff', fontSize: 18, fontWeight: '900', marginBottom: 10 },
    resultMeta: { flexDirection: 'row', marginBottom: 12 },
    metaText: { color: '#666', fontSize: 12, marginRight: 20 },
    staffRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#1a1a1a', paddingTop: 10 },
    staffText: { color: '#ccc', fontSize: 12, marginRight: 25 },
    emptyText: { color: '#444', textAlign: 'center', marginTop: 100, fontSize: 16 }
});

export default SearchScreen;
