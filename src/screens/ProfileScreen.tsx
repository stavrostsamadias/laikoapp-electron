import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';

const ProfileScreen = () => {
  const { user, logout } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Προφίλ Χρήστη</Text>
      
      <View style={styles.card}>
        <View style={styles.header}>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user?.fullname?.charAt(0).toUpperCase() || 'L'}</Text>
            </View>
            <View>
                <Text style={styles.fullname}>{user?.fullname}</Text>
                <Text style={styles.email}>{user?.email}</Text>
                <Text style={styles.roleLabel}>{user?.role === 'ADMIN' ? 'ΔΙΑΧΕΙΡΙΣΤΗΣ' : 'ΧΡΗΣΤΗΣ'}</Text>
            </View>
        </View>

        <TouchableOpacity style={styles.editBtn}>
            <Text style={styles.editBtnText}>Επεξεργασία Προφίλ</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Text style={styles.logoutBtnText}>Αποσύνδεση</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 60,
  },
  title: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 40,
  },
  card: {
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 40,
    borderWidth: 1,
    borderColor: '#222',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 40,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#0078D4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 24,
    borderWidth: 3,
    borderColor: '#0078D4',
  },
  avatarText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  fullname: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
  },
  email: {
    color: '#888',
    fontSize: 16,
    marginTop: 4,
  },
  roleLabel: {
    color: '#0078D4',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 8,
    letterSpacing: 1,
  },
  editBtn: {
    backgroundColor: '#0078D4',
    paddingVertical: 14,
    borderRadius: 4,
    alignItems: 'center',
    marginBottom: 16,
  },
  editBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoutBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 14,
    borderRadius: 4,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#f44336',
    fontSize: 16,
    fontWeight: 'bold',
  }
});

export default ProfileScreen;
