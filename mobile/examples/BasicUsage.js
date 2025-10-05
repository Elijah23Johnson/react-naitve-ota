import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import OTAUpdate from 'react-native-ota-update';

const BasicUsage = () => {
  const [isChecking, setIsChecking] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Configure OTA updates
    OTAUpdate.configure({
      updateUrl: 'https://your-server.com/api/check-update',
      bundleUrl: 'https://your-server.com/bundles',
      currentVersion: '1.0.0',
      checkInterval: 300000, // 5 minutes
      autoDownload: false,
      autoInstall: false,
      onProgress: (progressData) => {
        setProgress(progressData.percentage);
      },
      onError: (error) => {
        console.error('OTA Error:', error);
        Alert.alert('Update Error', error.message);
      },
    });

    // Start automatic checking
    OTAUpdate.startAutoCheck();
  }, []);

  const checkForUpdate = async () => {
    setIsChecking(true);
    try {
      const info = await OTAUpdate.checkForUpdate();
      setUpdateInfo(info);
      
      if (info.available) {
        Alert.alert(
          'Update Available',
          `Version ${info.version} is available. Would you like to download it?`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Download', onPress: downloadUpdate },
          ]
        );
      } else {
        Alert.alert('No Updates', 'You are running the latest version.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to check for updates: ' + error.message);
    } finally {
      setIsChecking(false);
    }
  };

  const downloadUpdate = async () => {
    setIsDownloading(true);
    setProgress(0);
    
    try {
      const result = await OTAUpdate.downloadUpdate();
      
      if (result.success) {
        Alert.alert(
          'Download Complete',
          'Update downloaded successfully. Would you like to install it now?',
          [
            { text: 'Later', style: 'cancel' },
            { text: 'Install', onPress: installUpdate },
          ]
        );
      } else {
        Alert.alert('Download Failed', result.error || 'Unknown error');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to download update: ' + error.message);
    } finally {
      setIsDownloading(false);
    }
  };

  const installUpdate = async () => {
    setIsInstalling(true);
    
    try {
      const result = await OTAUpdate.installUpdate();
      
      if (result.success) {
        Alert.alert('Success', 'Update installed successfully. The app will restart.');
      } else {
        Alert.alert('Installation Failed', result.error || 'Unknown error');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to install update: ' + error.message);
    } finally {
      setIsInstalling(false);
    }
  };

  const getVersionInfo = async () => {
    try {
      const versionInfo = await OTAUpdate.getVersionInfo();
      Alert.alert(
        'Version Info',
        `Current: ${versionInfo.current}\nLatest: ${versionInfo.latest || 'N/A'}\nUpdate Available: ${versionInfo.updateAvailable ? 'Yes' : 'No'}`
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to get version info: ' + error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>OTA Update Example</Text>
      
      {updateInfo && (
        <View style={styles.updateInfo}>
          <Text style={styles.updateText}>
            Update Available: {updateInfo.available ? 'Yes' : 'No'}
          </Text>
          {updateInfo.available && (
            <Text style={styles.versionText}>
              Version: {updateInfo.version}
            </Text>
          )}
        </View>
      )}

      {isDownloading && (
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>
            Downloading... {progress}%
          </Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.button, isChecking && styles.buttonDisabled]}
        onPress={checkForUpdate}
        disabled={isChecking || isDownloading || isInstalling}
      >
        {isChecking ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Check for Updates</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.secondaryButton, isDownloading && styles.buttonDisabled]}
        onPress={downloadUpdate}
        disabled={!updateInfo?.available || isDownloading || isInstalling}
      >
        {isDownloading ? (
          <ActivityIndicator color="#007AFF" />
        ) : (
          <Text style={[styles.buttonText, styles.secondaryButtonText]}>
            Download Update
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.primaryButton, isInstalling && styles.buttonDisabled]}
        onPress={installUpdate}
        disabled={isDownloading || isInstalling}
      >
        {isInstalling ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Install Update</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.infoButton]}
        onPress={getVersionInfo}
        disabled={isChecking || isDownloading || isInstalling}
      >
        <Text style={[styles.buttonText, styles.infoButtonText]}>
          Version Info
        </Text>
      </TouchableOpacity>
    </View>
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
    marginBottom: 30,
    color: '#333',
  },
  updateInfo: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  updateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  versionText: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  progressContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  progressText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
    color: '#333',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  primaryButton: {
    backgroundColor: '#34C759',
  },
  infoButton: {
    backgroundColor: '#FF9500',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#007AFF',
  },
  infoButtonText: {
    color: '#fff',
  },
});

export default BasicUsage;
