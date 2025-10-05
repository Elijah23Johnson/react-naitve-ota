import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Switch,
  TextInput,
  ScrollView,
} from 'react-native';
import OTAUpdate, { OTAConfig, UpdateInfo, DownloadProgress } from 'react-native-ota-update';

interface AppState {
  isConfigured: boolean;
  isChecking: boolean;
  isDownloading: boolean;
  isInstalling: boolean;
  updateInfo: UpdateInfo | null;
  progress: number;
  autoCheckEnabled: boolean;
  autoDownloadEnabled: boolean;
  autoInstallEnabled: boolean;
  updateUrl: string;
  bundleUrl: string;
  currentVersion: string;
  availableVersions: string[];
}

const AdvancedUsage: React.FC = () => {
  const [state, setState] = useState<AppState>({
    isConfigured: false,
    isChecking: false,
    isDownloading: false,
    isInstalling: false,
    updateInfo: null,
    progress: 0,
    autoCheckEnabled: false,
    autoDownloadEnabled: false,
    autoInstallEnabled: false,
    updateUrl: 'https://your-server.com/api/check-update',
    bundleUrl: 'https://your-server.com/bundles',
    currentVersion: '1.0.0',
    availableVersions: [],
  });

  const updateState = useCallback((updates: Partial<AppState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  const handleError = useCallback((error: any) => {
    console.error('OTA Error:', error);
    Alert.alert('Error', error.message || 'An error occurred');
  }, []);

  const handleProgress = useCallback((progressData: DownloadProgress) => {
    updateState({ progress: progressData.percentage });
  }, [updateState]);

  const configureOTA = useCallback(() => {
    try {
      const config: OTAConfig = {
        updateUrl: state.updateUrl,
        bundleUrl: state.bundleUrl,
        currentVersion: state.currentVersion,
        checkInterval: 300000, // 5 minutes
        autoDownload: state.autoDownloadEnabled,
        autoInstall: state.autoInstallEnabled,
        retryAttempts: 3,
        retryDelay: 5000,
        headers: {
          'X-App-Version': state.currentVersion,
          'X-Platform': 'react-native',
        },
        onProgress: handleProgress,
        onError: handleError,
      };

      OTAUpdate.configure(config);
      updateState({ isConfigured: true });
      Alert.alert('Success', 'OTA module configured successfully');
    } catch (error) {
      handleError(error);
    }
  }, [state, handleError, handleProgress, updateState]);

  const checkForUpdate = useCallback(async () => {
    if (!state.isConfigured) {
      Alert.alert('Error', 'Please configure the OTA module first');
      return;
    }

    updateState({ isChecking: true });
    try {
      const info = await OTAUpdate.checkForUpdate();
      updateState({ updateInfo: info });
      
      if (info.available) {
        Alert.alert(
          'Update Available',
          `Version ${info.version} is available.\n\nChangelog: ${info.changelog || 'No changelog available'}`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Download', onPress: downloadUpdate },
          ]
        );
      } else {
        Alert.alert('No Updates', 'You are running the latest version.');
      }
    } catch (error) {
      handleError(error);
    } finally {
      updateState({ isChecking: false });
    }
  }, [state.isConfigured, handleError, updateState]);

  const downloadUpdate = useCallback(async () => {
    updateState({ isDownloading: true, progress: 0 });
    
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
      handleError(error);
    } finally {
      updateState({ isDownloading: false });
    }
  }, [handleError, updateState]);

  const installUpdate = useCallback(async () => {
    updateState({ isInstalling: true });
    
    try {
      const result = await OTAUpdate.installUpdate();
      
      if (result.success) {
        Alert.alert('Success', 'Update installed successfully. The app will restart.');
      } else {
        Alert.alert('Installation Failed', result.error || 'Unknown error');
      }
    } catch (error) {
      handleError(error);
    } finally {
      updateState({ isInstalling: false });
    }
  }, [handleError, updateState]);

  const toggleAutoCheck = useCallback(() => {
    if (state.autoCheckEnabled) {
      OTAUpdate.stopAutoCheck();
      updateState({ autoCheckEnabled: false });
    } else {
      OTAUpdate.startAutoCheck();
      updateState({ autoCheckEnabled: true });
    }
  }, [state.autoCheckEnabled, updateState]);

  const getVersionInfo = useCallback(async () => {
    try {
      const versionInfo = await OTAUpdate.getVersionInfo();
      const availableVersions = await OTAUpdate.getAvailableVersions();
      
      updateState({ availableVersions });
      
      Alert.alert(
        'Version Info',
        `Current: ${versionInfo.current}\nLatest: ${versionInfo.latest || 'N/A'}\nUpdate Available: ${versionInfo.updateAvailable ? 'Yes' : 'No'}\n\nAvailable Versions: ${availableVersions.join(', ') || 'None'}`
      );
    } catch (error) {
      handleError(error);
    }
  }, [handleError, updateState]);

  const rollback = useCallback(async () => {
    try {
      const result = await OTAUpdate.rollback();
      
      if (result.success) {
        Alert.alert('Success', 'Rollback completed successfully. The app will restart.');
      } else {
        Alert.alert('Rollback Failed', result.error || 'Unknown error');
      }
    } catch (error) {
      handleError(error);
    }
  }, [handleError]);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Advanced OTA Update Example</Text>
      
      {/* Configuration Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Configuration</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Update URL:</Text>
          <TextInput
            style={styles.input}
            value={state.updateUrl}
            onChangeText={(text) => updateState({ updateUrl: text })}
            placeholder="https://your-server.com/api/check-update"
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Bundle URL:</Text>
          <TextInput
            style={styles.input}
            value={state.bundleUrl}
            onChangeText={(text) => updateState({ bundleUrl: text })}
            placeholder="https://your-server.com/bundles"
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Current Version:</Text>
          <TextInput
            style={styles.input}
            value={state.currentVersion}
            onChangeText={(text) => updateState({ currentVersion: text })}
            placeholder="1.0.0"
          />
        </View>
        
        <TouchableOpacity
          style={[styles.button, styles.configureButton]}
          onPress={configureOTA}
        >
          <Text style={styles.buttonText}>Configure OTA</Text>
        </TouchableOpacity>
      </View>

      {/* Auto Settings Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Auto Settings</Text>
        
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Auto Check</Text>
          <Switch
            value={state.autoCheckEnabled}
            onValueChange={toggleAutoCheck}
            disabled={!state.isConfigured}
          />
        </View>
        
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Auto Download</Text>
          <Switch
            value={state.autoDownloadEnabled}
            onValueChange={(value) => updateState({ autoDownloadEnabled: value })}
            disabled={!state.isConfigured}
          />
        </View>
        
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Auto Install</Text>
          <Switch
            value={state.autoInstallEnabled}
            onValueChange={(value) => updateState({ autoInstallEnabled: value })}
            disabled={!state.isConfigured}
          />
        </View>
      </View>

      {/* Update Info Section */}
      {state.updateInfo && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Update Information</Text>
          <View style={styles.updateInfo}>
            <Text style={styles.updateText}>
              Available: {state.updateInfo.available ? 'Yes' : 'No'}
            </Text>
            {state.updateInfo.available && (
              <>
                <Text style={styles.versionText}>
                  Version: {state.updateInfo.version}
                </Text>
                {state.updateInfo.changelog && (
                  <Text style={styles.changelogText}>
                    Changelog: {state.updateInfo.changelog}
                  </Text>
                )}
                {state.updateInfo.forceUpdate && (
                  <Text style={styles.forceUpdateText}>
                    ⚠️ Force Update Required
                  </Text>
                )}
              </>
            )}
          </View>
        </View>
      )}

      {/* Progress Section */}
      {state.isDownloading && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Download Progress</Text>
          <View style={styles.progressContainer}>
            <Text style={styles.progressText}>
              Downloading... {state.progress}%
            </Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${state.progress}%` }]} />
            </View>
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Actions</Text>
        
        <TouchableOpacity
          style={[styles.button, state.isChecking && styles.buttonDisabled]}
          onPress={checkForUpdate}
          disabled={!state.isConfigured || state.isChecking || state.isDownloading || state.isInstalling}
        >
          {state.isChecking ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Check for Updates</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton, state.isDownloading && styles.buttonDisabled]}
          onPress={downloadUpdate}
          disabled={!state.updateInfo?.available || state.isDownloading || state.isInstalling}
        >
          {state.isDownloading ? (
            <ActivityIndicator color="#007AFF" />
          ) : (
            <Text style={[styles.buttonText, styles.secondaryButtonText]}>
              Download Update
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.primaryButton, state.isInstalling && styles.buttonDisabled]}
          onPress={installUpdate}
          disabled={state.isDownloading || state.isInstalling}
        >
          {state.isInstalling ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Install Update</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.infoButton]}
          onPress={getVersionInfo}
          disabled={!state.isConfigured}
        >
          <Text style={[styles.buttonText, styles.infoButtonText]}>
            Version Info
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.warningButton]}
          onPress={rollback}
          disabled={!state.isConfigured}
        >
          <Text style={[styles.buttonText, styles.warningButtonText]}>
            Rollback
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
    color: '#333',
  },
  section: {
    backgroundColor: '#fff',
    margin: 10,
    padding: 15,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  inputGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    padding: 10,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  switchLabel: {
    fontSize: 16,
    color: '#333',
  },
  updateInfo: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 6,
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
  changelogText: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
    fontStyle: 'italic',
  },
  forceUpdateText: {
    fontSize: 14,
    color: '#ff6b6b',
    marginTop: 5,
    fontWeight: '600',
  },
  progressContainer: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 6,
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
  configureButton: {
    backgroundColor: '#34C759',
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
  warningButton: {
    backgroundColor: '#FF3B30',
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
  warningButtonText: {
    color: '#fff',
  },
});

export default AdvancedUsage;
