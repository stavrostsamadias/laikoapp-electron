import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getDBConnection } from '../services/DatabaseService';

const HOURS = Array.from({ length: 16 }, (_, i) => i + 8); // 08:00 to 23:00
const DAYS = ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'];

const ScheduleScreen = () => {
    const { user } = useAuth();
    const [events, setEvents] = useState<any[]>([]);
    const [isModalVisible, setModalVisible] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<{ dayIndex: number, hour: number } | null>(null);
    const [eventTitle, setEventTitle] = useState('');
    const [editingEventId, setEditingEventId] = useState<number | null>(null);
    
    useEffect(() => {
        loadEvents();
        const interval = setInterval(checkNotifications, 30000); // Check every 30 seconds
        return () => clearInterval(interval);
    }, []);

    const loadEvents = async () => {
        try {
            const db = await getDBConnection();
            const results = await db.executeSql('SELECT * FROM CalendarEvents');
            const items = [];
            for (let i = 0; i < results[0].rows.length; i++) {
                items.push(results[0].rows.item(i));
            }
            setEvents(items);
        } catch (e) {
            console.error(e);
        }
    };

    const checkNotifications = async () => {
        const now = new Date();
        events.forEach(event => {
            if (event.notified === 1) return;
            
            const [h, m] = event.startTime.split(':').map(Number);
            const eventDate = new Date(); // Simplification: using today
            eventDate.setHours(h, m, 0);
            
            const diffMinutes = (eventDate.getTime() - now.getTime()) / 60000;

            if (diffMinutes > 0 && diffMinutes <= 5) {
                markAsNotified(event.id);
                Alert.alert(
                    '🔔 Υπενθύμιση',
                    `Το περιστατικό "${event.title}" ξεκινάει σε 5 λεπτά!`
                );
            }
        });
    };

    const markAsNotified = async (id: number) => {
        try {
            const db = await getDBConnection();
            await db.executeSql('UPDATE CalendarEvents SET notified = 1 WHERE id = ?', [id]);
            loadEvents();
        } catch (e) { console.error(e); }
    };

    const handleSlotPress = (dayIndex: number, hour: number) => {
        const time = `${hour.toString().padStart(2, '0')}:00`;
        const existing = events.find(e => e.startTime === time); // Simplified slot matching
        
        if (existing) {
            setEventTitle(existing.title);
            setEditingEventId(existing.id);
        } else {
            setEventTitle('');
            setEditingEventId(null);
        }
        
        setSelectedSlot({ dayIndex, hour });
        setModalVisible(true);
    };

    const handleSaveEvent = async () => {
        if (!eventTitle.trim() || !selectedSlot) return;

        try {
            const db = await getDBConnection();
            const time = `${selectedSlot.hour.toString().padStart(2, '0')}:00`;
            
            if (editingEventId) {
                await db.executeSql(
                    'UPDATE CalendarEvents SET title = ? WHERE id = ?',
                    [eventTitle, editingEventId]
                );
            } else {
                await db.executeSql(
                    'INSERT INTO CalendarEvents (title, date, startTime, endTime) VALUES (?, ?, ?, ?)',
                    [eventTitle, '2026-03-06', time, time]
                );
            }
            
            setModalVisible(false);
            loadEvents();
        } catch (e) {
            console.error(e);
        }
    };

    const handleDeleteEvent = async () => {
        if (!editingEventId) return;

        Alert.alert(
            'Διαγραφή',
            'Θέλετε να διαγράψετε αυτό το περιστατικό από το πρόγραμμα;',
            [
                { text: 'Όχι' },
                { 
                    text: 'Ναι', 
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const db = await getDBConnection();
                            await db.executeSql('DELETE FROM CalendarEvents WHERE id = ?', [editingEventId]);
                            setModalVisible(false);
                            loadEvents();
                        } catch (e) { console.error(e); }
                    }
                }
            ]
        );
    };

    const renderEvent = (dayIndex: number, hour: number) => {
        const time = `${hour.toString().padStart(2, '0')}:00`;
        const found = events.find(e => e.startTime === time);
        if (found) {
            return (
                <View style={styles.eventBox}>
                    <Text style={styles.eventText} numberOfLines={3}>{found.title}</Text>
                </View>
            );
        }
        return null;
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Πρόγραμμα Αγγειογραφικού</Text>
                <Text style={styles.subtitle}>2 - 8 Μαρτίου 2026</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View>
                    <View style={styles.daysRow}>
                        <View style={styles.timeLabelCell} />
                        {DAYS.map(day => (
                            <View key={day} style={styles.dayHeader}>
                                <Text style={styles.dayHeaderText}>{day}</Text>
                            </View>
                        ))}
                    </View>

                    <ScrollView style={styles.gridScroll}>
                        {HOURS.map(hour => (
                            <View key={hour} style={styles.hourRow}>
                                <View style={styles.timeLabelCell}>
                                    <Text style={styles.timeLabelText}>{hour}:00</Text>
                                </View>
                                {DAYS.map((_, dayIndex) => (
                                    <TouchableOpacity 
                                        key={dayIndex} 
                                        style={styles.cell}
                                        onPress={() => handleSlotPress(dayIndex, hour)}
                                    >
                                        {renderEvent(dayIndex, hour)}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </ScrollView>

            <Modal visible={isModalVisible} transparent animationType="fade">
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>{editingEventId ? 'Τροποποίηση' : 'Νέα Καταχώρηση'}</Text>
                        <TextInput 
                            style={styles.modalInput}
                            value={eventTitle}
                            onChangeText={setEventTitle}
                            placeholder="Περιγραφή..."
                            placeholderTextColor="#666"
                            autoFocus
                            multiline
                        />
                        <View style={styles.modalButtons}>
                            {editingEventId && (
                                <TouchableOpacity onPress={handleDeleteEvent} style={styles.deleteBtn}>
                                    <Text style={styles.deleteText}>Διαγραφή</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}>
                                <Text style={styles.cancelText}>Άκυρο</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handleSaveEvent} style={styles.confirmBtn}>
                                <Text style={styles.confirmText}>Αποθήκευση</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000', padding: 20 },
    header: { marginBottom: 20, paddingLeft: 40 },
    title: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
    subtitle: { color: '#107C10', fontSize: 14, marginTop: 4 },
    daysRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#222' },
    dayHeader: { width: 150, padding: 10, alignItems: 'center' },
    dayHeaderText: { color: '#aaa', fontWeight: 'bold', fontSize: 12 },
    timeLabelCell: { width: 60, justifyContent: 'center', alignItems: 'center' },
    timeLabelText: { color: '#555', fontSize: 10 },
    gridScroll: { flex: 1 },
    hourRow: { flexDirection: 'row', height: 80, borderBottomWidth: 1, borderBottomColor: '#111' },
    cell: { width: 150, borderLeftWidth: 1, borderLeftColor: '#111', padding: 4 },
    eventBox: { backgroundColor: '#107C10', borderRadius: 4, padding: 8, flex: 1 },
    eventText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
    modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { backgroundColor: '#1a1a1a', width: 400, padding: 30, borderRadius: 8, borderWidth: 1, borderColor: '#333' },
    modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
    modalInput: { backgroundColor: '#000', color: '#fff', padding: 15, borderRadius: 4, marginBottom: 20, minHeight: 80, textAlignVertical: 'top' },
    modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
    deleteBtn: { marginRight: 'auto' },
    deleteText: { color: '#ff4444' },
    cancelBtn: { marginRight: 20 },
    cancelText: { color: '#aaa' },
    confirmBtn: { backgroundColor: '#107C10', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 4 },
    confirmText: { color: '#fff', fontWeight: 'bold' }
});

export default ScheduleScreen;
