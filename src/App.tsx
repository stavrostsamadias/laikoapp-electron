import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  ActivityIndicator,
} from 'react-native';

import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import NewPatientScreen from './screens/NewPatientScreen';
import NewIncidentScreen from './screens/NewIncidentScreen';
import NewDoctorScreen from './screens/NewDoctorScreen';
import NewTechScreen from './screens/NewTechScreen';
import NewProcedureScreen from './screens/NewProcedureScreen';
import NewMaterialScreen from './screens/NewMaterialScreen';
import ScheduleScreen from './screens/ScheduleScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';
import DynamicFormScreen from './screens/DynamicFormScreen';
import SearchScreen from './screens/SearchScreen';
import ReportsScreen from './screens/ReportsScreen';

function MainApp(): React.JSX.Element {
  const { user, isLoading: isAuthLoading } = useAuth();
  console.log('[App] electronAPI keys:', Object.keys((window as any).electronAPI || {}));
  const [currentScreen, setCurrentScreen] = useState('Home');
  const [screenParams, setScreenParams] = useState<any>({});

  const handleNavigate = (screen: string, params: any = {}) => {
    setCurrentScreen(screen);
    setScreenParams(params);
  };

  if (isAuthLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0078D4" />
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const renderScreen = () => {
    // Admin only screens
    const isAdminOnly = currentScreen.startsWith('Dynamic_') || currentScreen === 'Settings';
    if (isAdminOnly && user?.role !== 'ADMIN') {
        return <DashboardScreen onNavigate={handleNavigate} />;
    }

    if (currentScreen.startsWith('Dynamic_')) {
        return <DynamicFormScreen menuId={screenParams.menuId} />;
    }

    switch (currentScreen) {
      case 'NewIncident':
        return <NewIncidentScreen />;
      case 'NewPatient':
        return <NewPatientScreen />;
      case 'NewDoctor':
        return <NewDoctorScreen />;
      case 'NewTech':
        return <NewTechScreen />;
      case 'NewProcedure':
        return <NewProcedureScreen />;
      case 'NewMaterial':
        return <NewMaterialScreen />;
      case 'Schedule':
        return <ScheduleScreen />;
      case 'Profile':
        return <ProfileScreen />;
      case 'Settings':
      case 'Settings_Users':
      case 'Settings_Menus':
      case 'Settings_Fields':
        return <SettingsScreen initialView={(currentScreen.startsWith('Settings_') ? currentScreen.split('_')[1].toLowerCase() : 'overview') as any} />;
      case 'Search':
        return <SearchScreen onNavigate={handleNavigate} />;
      case 'Reports':
        return <ReportsScreen />;
      case 'Home':
      default:
        return <DashboardScreen onNavigate={handleNavigate} />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.layout}>
        <Sidebar 
           onNavigate={handleNavigate} 
           activeScreen={currentScreen} 
        />
        
        <View style={styles.mainContent}>
          {renderScreen()}
        </View>
      </View>
    </View>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  layout: {
    flex: 1,
    flexDirection: 'row',
  },
  mainContent: {
    flex: 1,
    backgroundColor: '#000000',
  }
});
