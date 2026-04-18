import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, Alert } from 'react-native';
import { getDBConnection } from '../services/DatabaseService';

// @ts-ignore
const { electronAPI } = window;

const ReportsScreen = () => {
    const [reportType, setReportType] = useState('Incidents'); // Incidents, Patients, Doctors, Techs
    const [filterType, setFilterType] = useState('Range'); // Day, Month, Year, Range
    const [dateValue, setDateValue] = useState(''); // YYYY-MM-DD, YYYY-MM, or YYYY
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    
    const [stats, setStats] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [isCalculating, setIsCalculating] = useState(false);

    const getBoilerplate = () => {
        switch (reportType) {
            case 'Incidents':
                return "Η παρούσα αναφορά καταγράφει τον συνολικό όγκο των επεμβατικών πράξεων στην επιλεγμένη χρονική περίοδο. Επιτρέπει στον αναλυτή να αξιολογήσει την πληρότητα των αιθουσών και τον φόρτο εργασίας του τμήματος.";
            case 'Patients':
                return "Η αναφορά μοναδικών ασθενών εστιάζει στον αριθμό των διακριτών ατόμων που εξυπηρετήθηκαν. Είναι απαραίτητη για την κατανόηση της διείσδυσης των υπηρεσιών στον πληθυσμό και την αναγνώριση επαναλαμβανόμενων περιστατικών.";
            case 'Doctors':
                return "Ανάλυση δραστηριότητας ιατρικού προσωπικού. Καταγράφει τον αριθμό των περιστατικών ανά ιατρό, διευκολύνοντας την αξιολόγηση της κλινικής εμπειρίας και την κατανομή των εφημεριών.";
            case 'Techs':
                return "Ανάλυση δραστηριότητας τεχνολόγων και παραϊατρικού προσωπικού. Παρέχει δεδομένα για την τεχνική υποστήριξη των επεμβάσεων και την αποδοτικότητα της ομάδας υποστήριξης.";
            default:
                return "";
        }
    };

    const handleCalculate = async () => {
        setIsCalculating(true);
        try {
            const db = await getDBConnection();
            let sql = "";
            let params: any[] = [];
            let whereClause = " WHERE 1=1";

            // Build Date Filter
            if (filterType === 'Day' && dateValue) {
                whereClause += " AND i.incident_date = ?";
                params.push(dateValue);
            } else if (filterType === 'Month' && dateValue) {
                whereClause += " AND i.incident_date LIKE ?";
                params.push(`${dateValue}%`);
            } else if (filterType === 'Year' && dateValue) {
                whereClause += " AND i.incident_date LIKE ?";
                params.push(`${dateValue}%`);
            } else if (filterType === 'Range') {
                if (dateFrom) {
                    whereClause += " AND i.incident_date >= ?";
                    params.push(dateFrom);
                }
                if (dateTo) {
                    whereClause += " AND i.incident_date <= ?";
                    params.push(dateTo);
                }
            }

            if (reportType === 'Incidents') {
                sql = `SELECT i.incident_date, pr.name as label, COUNT(*) as value 
                       FROM Incidents i 
                       LEFT JOIN Procedures pr ON i.proc_id = pr.id 
                       ${whereClause} 
                       GROUP BY i.id ORDER BY i.incident_date DESC`;
            } else if (reportType === 'Patients') {
                sql = `SELECT p.lastname || ' ' || p.firstname as label, i.incident_date, COUNT(*) as value 
                       FROM Incidents i 
                       JOIN Patients p ON i.patient_id = p.id 
                       ${whereClause} 
                       GROUP BY p.id ORDER BY p.lastname ASC`;
            } else if (reportType === 'Doctors') {
                sql = `SELECT d.lastname || ' ' || d.firstname as label, COUNT(*) as value 
                       FROM Incidents i 
                       JOIN Doctors d ON i.doctor_id = d.id 
                       ${whereClause} 
                       GROUP BY d.id ORDER BY value DESC`;
            } else if (reportType === 'Techs') {
                sql = `SELECT t.lastname || ' ' || t.firstname as label, COUNT(*) as value 
                       FROM Incidents i 
                       JOIN Technologists t ON i.tech_id = t.id 
                       ${whereClause} 
                       GROUP BY t.id ORDER BY value DESC`;
            }

            const res = await db.executeSql(sql, params);
            const items = [];
            let total = 0;
            for (let i = 0; i < res[0].rows.length; i++) {
                const item = res[0].rows.item(i);
                items.push(item);
                total += (reportType === 'Incidents' || reportType === 'Patients') ? 1 : item.value;
            }
            
            // For unique patients, the total is the number of rows (since we grouped by p.id)
            if (reportType === 'Patients') {
                setTotalCount(items.length);
            } else {
                setTotalCount(total);
            }
            setStats(items);
        } catch (e) {
            console.error(e);
        } finally {
            setIsCalculating(false);
        }
    };

    const handleExport = async (format: string) => {
        if (!electronAPI) {
            Alert.alert("Error", "electronAPI is not available");
            return;
        }

        const filename = `Report_${reportType}_${new Date().toISOString().split('T')[0]}.${format.toLowerCase()}`;
        
        try {
            if (format === 'EXCEL') {
                const filePath = await electronAPI.saveExcel(filename, stats);
                if (filePath) {
                    Alert.alert("Success", `Report saved to: ${filePath}`);
                }
            } else if (format === 'PDF') {
                // Generate a simple HTML table for PDF
                const html = `
                    <html>
                        <head>
                            <style>
                                body { font-family: sans-serif; padding: 20px; }
                                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                                th { backgroundColor: #f2f2f2; }
                                h1 { color: #107C10; }
                            </style>
                        </head>
                        <body>
                            <h1>${reportType.toUpperCase()} REPORT</h1>
                            <p>Date: ${new Date().toLocaleString()}</p>
                            <table>
                                <thead>
                                    <tr>
                                        <th>DESCRIPTION</th>
                                        ${reportType === 'Incidents' || reportType === 'Patients' ? '<th>DATE</th>' : ''}
                                        <th>VALUE</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${stats.map(item => `
                                        <tr>
                                            <td>${item.label || 'Unknown'}</td>
                                            ${reportType === 'Incidents' || reportType === 'Patients' ? `<td>${item.incident_date || ''}</td>` : ''}
                                            <td>${item.value}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </body>
                    </html>
                `;
                const filePath = await electronAPI.savePDF(filename, html);
                if (filePath) {
                    Alert.alert("Success", `Report saved to: ${filePath}`);
                }
            }
        } catch (error: any) {
            console.error('Export Error:', error);
            Alert.alert("Error", `Failed to export: ${error.message}`);
        }
    };

    const renderStat = ({ item }: { item: any }) => (
        <View style={styles.statRow}>
            <Text style={styles.statLabelText}>{item.label || 'Unknown'}</Text>
            {item.incident_date && <Text style={styles.statDateText}>{item.incident_date}</Text>}
            <Text style={styles.statValueText}>{item.value}</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>ΣΤΑΤΙΣΤΙΚΕΣ ΑΝΑΦΟΡΕΣ</Text>

            <View style={styles.configCard}>
                <View style={styles.typeSelector}>
                    {['Incidents', 'Patients', 'Doctors', 'Techs'].map(t => (
                        <TouchableOpacity 
                            key={t}
                            style={[styles.typeBtn, reportType === t && styles.activeTypeBtn]} 
                            onPress={() => setReportType(t)}
                        >
                            <Text style={[styles.typeBtnText, reportType === t && styles.activeTypeBtnText]}>
                                {t === 'Incidents' ? 'ΠΕΡΙΣΤΑΤΙΚΑ' : t === 'Patients' ? 'ΑΣΘΕΝΕΙΣ' : t === 'Doctors' ? 'ΓΙΑΤΡΟΙ' : 'ΤΕΧΝΟΛΟΓΟΙ'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.filterSection}>
                    <View style={styles.filterTabs}>
                        {['Day', 'Month', 'Year', 'Range'].map(f => (
                            <TouchableOpacity 
                                key={f}
                                style={[styles.filterTab, filterType === f && styles.activeFilterTab]} 
                                onPress={() => setFilterType(f)}
                            >
                                <Text style={[styles.filterTabText, filterType === f && styles.activeFilterTabText]}>
                                    {f === 'Day' ? 'ΗΜΕΡΑ' : f === 'Month' ? 'ΜΗΝΑΣ' : f === 'Year' ? 'ΕΤΟΣ' : 'ΕΥΡΟΣ'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.inputArea}>
                        {filterType !== 'Range' ? (
                            <TextInput 
                                style={styles.input} 
                                placeholder={filterType === 'Day' ? "YYYY-MM-DD" : filterType === 'Month' ? "YYYY-MM" : "YYYY"}
                                placeholderTextColor="#444"
                                value={dateValue}
                                onChangeText={setDateValue}
                            />
                        ) : (
                            <View style={styles.rangeInputs}>
                                <TextInput style={styles.smallInput} placeholder="ΑΠΟ: YYYY-MM-DD" placeholderTextColor="#444" value={dateFrom} onChangeText={setDateFrom} />
                                <Text style={styles.dash}>-</Text>
                                <TextInput style={styles.smallInput} placeholder="ΕΩΣ: YYYY-MM-DD" placeholderTextColor="#444" value={dateTo} onChangeText={setDateTo} />
                            </View>
                        )}
                        <TouchableOpacity style={styles.calcBtn} onPress={handleCalculate}>
                            <Text style={styles.calcBtnText}>ΥΠΟΛΟΓΙΣΜΟΣ</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            <View style={styles.resultsArea}>
                <View style={styles.resultsHeader}>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryLabel}>ΣΥΝΟΛΟ</Text>
                        <Text style={styles.summaryValue}>{totalCount}</Text>
                    </View>
                    <View style={styles.boilerplateBox}>
                        <Text style={styles.boilerplateTitle}>ΙΑΤΡΙΚΗ ΑΝΑΛΥΣΗ</Text>
                        <Text style={styles.boilerplateText}>{getBoilerplate()}</Text>
                    </View>
                </View>

                <FlatList 
                    data={stats}
                    renderItem={renderStat}
                    keyExtractor={(item, index) => index.toString()}
                    ListHeaderComponent={
                        <View style={styles.tableHeader}>
                            <Text style={[styles.headerText, { flex: 2 }]}>ΠΕΡΙΓΡΑΦΗ</Text>
                            {reportType === 'Incidents' || reportType === 'Patients' ? <Text style={[styles.headerText, { flex: 1 }]}>ΗΜΕΡΟΜΗΝΙΑ</Text> : null}
                            <Text style={[styles.headerText, { textAlign: 'right' }]}>ΠΛΗΘΟΣ</Text>
                        </View>
                    }
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={<Text style={styles.emptyText}>Δεν υπάρχουν δεδομένα για την επιλεγμένη περίοδο.</Text>}
                />

                <View style={styles.exportActions}>
                    <TouchableOpacity style={[styles.exportBtn, {backgroundColor: '#217346'}]} onPress={() => handleExport('EXCEL')}>
                        <Text style={styles.exportBtnText}>ΕΞΑΓΩΓΗ EXCEL</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportBtn, {backgroundColor: '#E01E22'}]} onPress={() => handleExport('PDF')}>
                        <Text style={styles.exportBtnText}>ΕΞΑΓΩΓΗ PDF</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000', padding: 30 },
    title: { color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 20, letterSpacing: 1 },
    configCard: { backgroundColor: '#0a0a0a', borderRadius: 8, padding: 20, borderWidth: 1, borderColor: '#1a1a1a', marginBottom: 20 },
    typeSelector: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#1a1a1a', paddingBottom: 15, marginBottom: 15 },
    typeBtn: { paddingVertical: 8, paddingHorizontal: 15, marginRight: 10, borderRadius: 4, backgroundColor: '#111' },
    activeTypeBtn: { backgroundColor: '#107C10' },
    typeBtnText: { color: '#666', fontSize: 11, fontWeight: 'bold' },
    activeTypeBtnText: { color: '#fff' },
    filterSection: {  },
    filterTabs: { flexDirection: 'row', marginBottom: 15 },
    filterTab: { marginRight: 20, paddingBottom: 5 },
    activeFilterTab: { borderBottomWidth: 2, borderBottomColor: '#107C10' },
    filterTabText: { color: '#444', fontSize: 12, fontWeight: 'bold' },
    activeFilterTabText: { color: '#107C10' },
    inputArea: { flexDirection: 'row', alignItems: 'center' },
    input: { backgroundColor: '#000', color: '#fff', padding: 12, borderRadius: 4, flex: 1, borderWidth: 1, borderColor: '#222' },
    rangeInputs: { flex: 1, flexDirection: 'row', alignItems: 'center' },
    smallInput: { backgroundColor: '#000', color: '#fff', padding: 12, borderRadius: 4, flex: 1, borderWidth: 1, borderColor: '#222' },
    dash: { color: '#444', marginHorizontal: 10 },
    calcBtn: { backgroundColor: '#107C10', paddingVertical: 12, paddingHorizontal: 25, borderRadius: 4, marginLeft: 15 },
    calcBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
    resultsArea: { flex: 1, backgroundColor: '#050505', borderRadius: 8, padding: 20, borderWidth: 1, borderColor: '#111' },
    resultsHeader: { flexDirection: 'row', marginBottom: 20, height: 100 },
    summaryBox: { width: 120, backgroundColor: '#111', justifyContent: 'center', alignItems: 'center', borderRadius: 4, marginRight: 20 },
    summaryLabel: { color: '#107C10', fontSize: 10, fontWeight: 'bold', marginBottom: 5 },
    summaryValue: { color: '#fff', fontSize: 32, fontWeight: '900' },
    boilerplateBox: { flex: 1, backgroundColor: '#0a0a0a', padding: 15, borderRadius: 4, borderWidth: 1, borderColor: '#1a1a1a' },
    boilerplateTitle: { color: '#107C10', fontSize: 9, fontWeight: 'bold', marginBottom: 5 },
    boilerplateText: { color: '#aaa', fontSize: 12, lineHeight: 18, fontStyle: 'italic' },
    tableHeader: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#222', marginBottom: 10 },
    headerText: { color: '#444', fontSize: 10, fontWeight: 'bold' },
    statRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#111' },
    statLabelText: { color: '#eee', fontSize: 13, flex: 2 },
    statDateText: { color: '#666', fontSize: 12, flex: 1 },
    statValueText: { color: '#107C10', fontSize: 14, fontWeight: 'bold', width: 40, textAlign: 'right' },
    listContent: { paddingBottom: 20 },
    emptyText: { color: '#333', textAlign: 'center', marginTop: 40 },
    exportActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#1a1a1a', paddingTop: 20, justifyContent: 'flex-end' },
    exportBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 4, marginLeft: 15 },
    exportBtnText: { color: '#fff', fontSize: 11, fontWeight: 'bold' }
});

export default ReportsScreen;
