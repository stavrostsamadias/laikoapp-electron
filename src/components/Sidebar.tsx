import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getDBConnection } from '../services/DatabaseService';

interface SidebarProps {
  onNavigate: (screen: string, params?: any) => void;
  activeScreen: string;
}

const Sidebar = ({ onNavigate, activeScreen }: SidebarProps) => {
  const { user, logout } = useAuth();
  const [menus, setMenus] = useState<any[]>([]);

  useEffect(() => {
    loadMenus();
    const interval = setInterval(loadMenus, 3000);
    return () => clearInterval(interval);
  }, [activeScreen]);

  const loadMenus = async () => {
    try {
      const db = await getDBConnection();
      const results = await db.executeSql('SELECT * FROM AppMenus WHERE is_visible = 1 ORDER BY display_order ASC');
      const items = [];
      for (let i = 0; i < results[0].rows.length; i++) {
        items.push(results[0].rows.item(i));
      }
      setMenus(items);
    } catch (e) {
      console.error(e);
    }
  };

  const renderSection = (parentId: number | null, title?: string) => {
    let sectionItems = menus.filter(m => m.parent_id === parentId);
    
    // Permission Check: If NOT admin, hide Settings and potentially locked/custom items
    if (user?.role !== 'ADMIN') {
        sectionItems = sectionItems.filter(m => m.route !== 'Settings' && m.is_locked === 0);
    }

    if (sectionItems.length === 0 && parentId !== null) return null;

    return (
      <View key={parentId || 'root'}>
        {title && <Text style={styles.sectionHeader}>{title.toUpperCase()}</Text>}
        {sectionItems.map((item) => (
          <View key={item.id}>
            <TouchableOpacity 
              style={[
                styles.menuItem, 
                (activeScreen === item.route || (item.route === null && activeScreen.startsWith(`Dynamic_${item.id}`))) && styles.activeItem
              ]}
              onPress={() => onNavigate(item.route || `Dynamic_${item.id}`, { menuId: item.id })}
            >
              <Text style={styles.icon}>{item.is_locked ? '🔒' : (item.route === 'NewIncident' ? '📝' : '🔘')}</Text>
              <Text style={[
                styles.label, 
                (activeScreen === item.route || (item.route === null && activeScreen.startsWith(`Dynamic_${item.id}`))) && styles.activeText
              ]}>{item.title.toUpperCase()}</Text>
            </TouchableOpacity>
            {/* Render children if any */}
            {renderSection(item.id)}
          </View>
        ))}
      </View>
    );
  };

  const rootMenus = menus.filter(m => m.parent_id === null);

  return (
    <View style={styles.sidebar}>
      <TouchableOpacity 
        style={styles.profileSection} 
        onPress={() => onNavigate('Profile')}
      >
        <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.fullname?.charAt(0).toUpperCase() || 'L'}</Text>
        </View>
        <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.fullname || 'Admin'}</Text>
            <Text style={styles.scoreText}>Laiko Registry</Text>
        </View>
      </TouchableOpacity>
      
      <ScrollView showsVerticalScrollIndicator={false}>
        <TouchableOpacity 
          style={[styles.menuItem, activeScreen === 'Search' && styles.activeItem]} 
          onPress={() => onNavigate('Search')}
        >
          <Text style={styles.icon}>🔍</Text>
          <Text style={[styles.label, activeScreen === 'Search' && styles.activeText]}>ΑΝΑΖΗΤΗΣΗ</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.menuItem, activeScreen === 'Reports' && styles.activeItem]} 
          onPress={() => onNavigate('Reports')}
        >
          <Text style={styles.icon}>📊</Text>
          <Text style={[styles.label, activeScreen === 'Reports' && styles.activeText]}>ANΑΦΟΡΕΣ</Text>
        </TouchableOpacity>

        {rootMenus.map(root => renderSection(root.id, root.title))}
      </ScrollView>

      <View style={styles.bottomSection}>
        <TouchableOpacity style={styles.signOutBtn} onPress={logout}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    height: '100%',
    backgroundColor: 'rgba(20, 20, 20, 0.75)',
    paddingTop: 40,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.05)',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0078D4',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0078D4',
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 22,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  scoreText: {
    color: '#ccc',
    fontSize: 12,
    marginTop: 1,
  },
  sectionHeader: {
    color: '#666',
    fontSize: 11,
    fontWeight: 'bold',
    marginLeft: 20,
    marginTop: 20,
    marginBottom: 10,
    letterSpacing: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginVertical: 1,
  },
  icon: {
    fontSize: 18,
    marginRight: 16,
    color: '#FFFFFF',
    width: 24,
    textAlign: 'center',
  },
  label: {
    color: '#eee',
    fontSize: 14,
    fontWeight: '500',
  },
  bottomSection: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  signOutBtn: {
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 4,
  },
  signOutText: {
    color: '#888',
    fontSize: 12,
    fontWeight: '600',
  },
  activeItem: {
    backgroundColor: 'rgba(0, 120, 212, 0.15)',
    borderLeftWidth: 4,
    borderLeftColor: '#0078D4',
    paddingLeft: 16,
  },
  activeText: {
    color: '#0078D4',
    fontWeight: '700',
  }
});

export default Sidebar;
