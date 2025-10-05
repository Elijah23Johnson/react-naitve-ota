import React, { useState, useEffect } from 'react';
import { View, Text, Button, Alert, StyleSheet, ScrollView } from 'react-native';
import OTAUpdate, { OTAConfig, UpdateInfo } from '../src';

const APIUsage: React.FC = () => {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [currentVersion, setCurrentVersion] = useState('1.0.0');

  // Configure OTA Update
  useEffect(() => {
    const config: OTAConfig = {
      updateUrl: 'http://localhost:3000/api/check-update', // Your API server
      bundleUrl: 'http://localhost:3000/api/download', // Your API server
      currentVersion: currentVersion,
      checkInterval: 300000, // 5 minutes
      autoDownload: false,
      autoInstall: false,
      retryAttempts: 3,
      retryDelay: 5000,
      headers: {
        'X-API-Key': 'your-api-key', // Optional API key
      },
      onProgress: (progress) => {
        console.log('Download progress:', progress);
      },
      onError: (error) => {
        console.error('OTA Error:', error);
        Alert.alert('Update Error', error.message);
      },
    };

    OTAUpdate.configure(config);
  }, [currentVersion]);

  const checkForUpdate = async () => {
    try {
      setIsChecking(true);
      const update = await OTAUpdate.checkForUpdate();
      setUpdateInfo(update);
      
      if (update.available) {
        Alert.alert(
          'Update Available',
          `Version ${update.version} is available. ${update.changelog}`,
          [
            { text: 'Later', style: 'cancel' },
            { text: 'Download', onPress: downloadUpdate },
          ]
        );
      } else {
        Alert.alert('No Updates', 'You are running the latest version.');
      }
    } catch (error) {
      console.error('Check update error:', error);
      Alert.alert('Error', 'Failed to check for updates');
    } finally {
      setIsChecking(false);
    }
  };

  const downloadUpdate = async () => {
    try {
      setIsDownloading(true);
      const result = await OTAUpdate.downloadUpdate();
      
      if (result.success) {
        Alert.alert(
          'Download Complete',
          'Update downloaded successfully. Install now?',
          [
            { text: 'Later', style: 'cancel' },
            { text: 'Install', onPress: installUpdate },
          ]
        );
      } else {
        Alert.alert('Download Failed', result.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Error', 'Failed to download update');
    } finally {
      setIsDownloading(false);
    }
  };

  const installUpdate = async () => {
    try {
      setIsInstalling(true);
      const result = await OTAUpdate.installUpdate();
      
      if (result.success) {
        Alert.alert(
          'Installation Complete',
          'Update installed successfully. The app will restart.',
          [
            { text: 'OK', onPress: () => {
              // The app will automatically restart after installation
            }}
          ]
        );
      } else {
        Alert.alert('Installation Failed', result.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Install error:', error);
      Alert.alert('Error', 'Failed to install update');
    } finally {
      setIsInstalling(false);
    }
  };

  const getVersionInfo = async () => {
    try {
      const versionInfo = await OTAUpdate.getVersionInfo();
      Alert.alert(
        'Version Info',
        `Current: ${versionInfo.current}\nLatest: ${versionInfo.latest}\nUpdate Available: ${versionInfo.updateAvailable ? 'Yes' : 'No'}`
      );
    } catch (error) {
      console.error('Version info error:', error);
      Alert.alert('Error', 'Failed to get version info');
    }
  };

  const startAutoCheck = () => {
    OTAUpdate.startAutoCheck();
    Alert.alert('Auto Check', 'Automatic update checking started');
  };

  const stopAutoCheck = () => {
    OTAUpdate.stopAutoCheck();
    Alert.alert('Auto Check', 'Automatic update checking stopped');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>OTA Update Example</Text>
      <Text style={styles.subtitle}>Current Version: {currentVersion}</Text>
      
      {updateInfo && (
        <View style={styles.updateInfo}>
          <Text style={styles.updateTitle}>Update Information:</Text>
          <Text>Available: {updateInfo.available ? 'Yes' : 'No'}</Text>
          <Text>Version: {updateInfo.version}</Text>
          <Text>Changelog: {updateInfo.changelog}</Text>
          {updateInfo.size && <Text>Size: {updateInfo.size} bytes</Text>}
        </View>
      )}

      <View style={styles.buttonContainer}>
        <Button
          title={isChecking ? 'Checking...' : 'Check for Updates'}
          onPress={checkForUpdate}
          disabled={isChecking}
        />
        
        <Button
          title={isDownloading ? 'Downloading...' : 'Download Update'}
          onPress={downloadUpdate}
          disabled={isDownloading || !updateInfo?.available}
        />
        
        <Button
          title={isInstalling ? 'Installing...' : 'Install Update'}
          onPress={installUpdate}
          disabled={isInstalling}
        />
        
        <Button
          title="Get Version Info"
          onPress={getVersionInfo}
        />
        
        <Button
          title="Start Auto Check"
          onPress={startAutoCheck}
        />
        
        <Button
          title="Stop Auto Check"
          onPress={stopAutoCheck}
        />
      </View>

      <View style={styles.instructions}>
        <Text style={styles.instructionsTitle}>Setup Instructions:</Text>
        <Text>1. Start your API server: cd api && npm start</Text>
        <Text>2. Upload a bundle using the API</Text>
        <Text>3. Test the update flow</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
  },
  updateInfo: {
    backgroundColor: '#e8f4f8',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  updateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  buttonContainer: {
    gap: 10,
    marginBottom: 20,
  },
  instructions: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
});

export default APIUsage;
