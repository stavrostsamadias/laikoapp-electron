import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getDBConnection } from '../services/DatabaseService';

interface DashboardProps {
  onNavigate: (screen: string, params?: any) => void;
}

const DashboardScreen = ({ onNavigate }: DashboardProps) => {
  const { user } = useAuth();
  const [incidentCount, setIncidentCount] = useState(0);
  const [patientCount, setPatientCount] = useState(0);
  const [customMenus, setCustomMenus] = useState<any[]>([]);

  useEffect(() => {
    loadStats();
    loadMenus();
    const interval = setInterval(() => {
        loadStats();
        loadMenus();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      const db = await getDBConnection();
      const today = new Date().toISOString().split('T')[0];
      
      const incidentsRes = await db.executeSql('SELECT COUNT(*) as count FROM Incidents WHERE incident_date = ?', [today]);
      const patientsRes = await db.executeSql('SELECT COUNT(*) as count FROM Patients');

      const incidentRow = incidentsRes[0]?.rows?.item(0);
      const patientRow = patientsRes[0]?.rows?.item(0);

      setIncidentCount(incidentRow ? incidentRow.count : 0);
      setPatientCount(patientRow ? patientRow.count : 0);
    } catch (e) {
      console.error(e);
    }
  };

  const loadMenus = async () => {
    try {
      const db = await getDBConnection();
      // Fetch all visible menus. If it's a system container with no route, we might skip it, 
      // but the user wants to see their new menus.
      // So: visible menus that have a route (system) OR don't have a route but are user-created.
      const results = await db.executeSql('SELECT * FROM AppMenus WHERE is_visible = 1 AND show_in_quick_menu = 1 ORDER BY display_order ASC');
      const items = [];
      const rows = results[0]?.rows;
      if (rows) {
        for (let i = 0; i < rows.length; i++) {
            const item = rows.item(i);
            if (item && (item.route || item.is_system === 0)) {
                items.push(item);
            }
        }
      }
      setCustomMenus(items);
    } catch (e) {
      console.error(e);
    }
  };

  const QuickTile = ({ menu }: { menu: any }) => {
    const defaultIcon = menu.route === 'NewPatient' ? '👥' : 
                       menu.route === 'Schedule' ? '📅' :
                       menu.route === 'NewMaterial' ? '📦' :
                       menu.route === 'NewDoctor' ? '👨‍⚕️' :
                       menu.route === 'NewProcedure' ? '⚡' :
                       menu.route === 'NewTech' ? '🛠️' :
                       menu.route === 'Settings' ? '⚙️' : '🔘';
                       
    const defaultColor = menu.route === 'NewPatient' ? '#2E2E2E' : 
                        menu.route === 'Schedule' ? '#0078D4' :
                        menu.route === 'NewMaterial' ? '#0063B1' :
                        menu.route === 'NewDoctor' ? '#D83B01' :
                        menu.route === 'NewProcedure' ? '#FFB900' :
                        menu.route === 'NewTech' ? '#4945FF' :
                        menu.route === 'Settings' ? '#555' : '#111';

    return (
        <TouchableOpacity 
            style={[styles.tile, { backgroundColor: menu.tile_color || defaultColor }]} 
            onPress={() => onNavigate(menu.route || `Dynamic_${menu.id}`, { menuId: menu.id })}
        >
            {menu.tile_image ? (
                <ImageBackground source={{ uri: menu.tile_image }} style={styles.tileBg} imageStyle={{ borderRadius: 8 }}>
                    <View style={styles.tileOverlay}>
                        <Text style={styles.tileTitle}>{menu.title.toUpperCase()}</Text>
                    </View>
                </ImageBackground>
            ) : (
                <View style={styles.tileContent}>
                    <Text style={styles.tileIcon}>{defaultIcon}</Text>
                    <Text style={styles.tileTitle}>{menu.title.toUpperCase()}</Text>
                </View>
            )}
        </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.welcomeText}>ΓΕΙΑ ΣΑΣ, {user?.fullname?.toUpperCase() || 'ΣΤΑΥΡΟ'}</Text>
        
        {/* Hero Section - Quick Actions */}
        <View style={styles.heroRow}>
            <TouchableOpacity 
                style={styles.heroTile}
                onPress={() => onNavigate('NewIncident')}
            >
                <ImageBackground 
                    source={{ uri: 'file:///C:/Users/stayr/.gemini/antigravity/brain/1b7f922b-f02d-4719-8232-d487d1ab69b0/dashboard_hero_bg_1772814637124.png' }} 
                    style={styles.heroBg}
                    imageStyle={{ borderRadius: 8 }}
                >
                    <View style={styles.heroOverlay}>
                        <Text style={styles.heroIcon}>📝</Text>
                        <View>
                            <Text style={styles.heroTitle}>ΝΕΟ ΠΕΡΙΣΤΑΤΙΚΟ</Text>
                            <Text style={styles.heroSubtitle}>Άμεση καταχώρηση νέου ασθενή στην επεμβατική</Text>
                        </View>
                    </View>
                </ImageBackground>
            </TouchableOpacity>

            <View style={styles.statsContainer}>
                <View style={[styles.statBox, { borderLeftColor: '#107C10' }]}>
                    <Text style={styles.statCount}>{incidentCount}</Text>
                    <Text style={styles.statLabel}>ΠΕΡΙΣΤΑΤΙΚΑ ΣΗΜΕΡΑ</Text>
                </View>
                <View style={[styles.statBox, { borderLeftColor: '#25D366' }]}>
                    <Text style={styles.statCount}>{patientCount}</Text>
                    <Text style={styles.statLabel}>ΣΥΝΟΛΟ ΑΣΘΕΝΩΝ</Text>
                </View>
            </View>
        </View>

        <Text style={styles.sectionTitle}>QUICK MENU</Text>
        
        <View style={styles.grid}>
            {customMenus.filter(m => m.route !== 'NewIncident').map(menu => (
                <QuickTile key={menu.id} menu={menu} />
            ))}
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    padding: 40,
    paddingTop: 60,
  },
  welcomeText: {
    color: '#0078D4',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 10,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 40,
    marginBottom: 20,
    letterSpacing: 1,
  },
  heroRow: {
    flexDirection: 'row',
    height: 220,
  },
  heroTile: {
    flex: 2,
    marginRight: 20,
    elevation: 10,
  },
  heroBg: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  heroOverlay: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 25,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroIcon: {
    fontSize: 40,
    marginRight: 20,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
  },
  heroSubtitle: {
    color: '#ccc',
    fontSize: 12,
    marginTop: 4,
  },
  statsContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  statBox: {
    backgroundColor: '#111',
    flex: 0.47,
    padding: 20,
    borderRadius: 8,
    borderLeftWidth: 4,
    justifyContent: 'center',
  },
  statCount: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '900',
  },
  statLabel: {
    color: '#666',
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -10,
  },
  tile: {
    width: '31%',
    aspectRatio: 1.2,
    margin: '1%',
    borderRadius: 8,
    padding: 20,
    justifyContent: 'flex-end',
    elevation: 2,
  },
  tileContent: {
    // Keep content at bottom
  },
  tileIcon: {
    fontSize: 28,
    marginBottom: 15,
  },
  tileTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
  tileDesc: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
    marginTop: 5,
  },
  tileBg: {
    flex: 1,
    padding: 20,
    justifyContent: 'flex-end',
  },
  tileOverlay: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 5,
    borderRadius: 4,
    alignSelf: 'flex-start',
  }
});

export default DashboardScreen;
