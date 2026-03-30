import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  KeyboardAvoidingView,
  ActivityIndicator
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { documentDirectory, writeAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import { captureRef } from 'react-native-view-shot';
import Slider from '@react-native-community/slider';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function QRCodeGenerator() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [url, setUrl] = useState('');
  const [isValidUrl, setIsValidUrl] = useState(false);
  
  // Customization state
  const [qrSize, setQrSize] = useState(200);
  const [fgColor, setFgColor] = useState('#000000'); // dark
  const [bgColor, setBgColor] = useState('#FFFFFF'); // white
  
  const [isSaving, setIsSaving] = useState(false);
  const viewShotRef = useRef<any>(null);

  const [status, requestPermission] = MediaLibrary.usePermissions();

  useEffect(() => {
    if (status === null) {
      requestPermission();
    }
  }, [status]);

  const handleUrlChange = (text: string) => {
    setUrl(text);
    if (text.trim() === '') {
      setIsValidUrl(false);
      return;
    }
    try {
      const urlToTest = text.startsWith('http') ? text : `https://${text}`;
      new URL(urlToTest);
      
      if (!text.includes('.')) {
        setIsValidUrl(false);
        return;
      }
      setIsValidUrl(true);
    } catch (_) {
      setIsValidUrl(false);
    }
  };

  const handleDownload = async () => {
    if (!viewShotRef.current) return;
    
    if (status?.status !== 'granted') {
      const permission = await requestPermission();
      if (permission.status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to save photos to your device.');
        return;
      }
    }

    try {
      setIsSaving(true);
      
      const uri = await captureRef(viewShotRef, {
        format: 'png',
        quality: 1,
      });

      // Save to media library (Mobile) or download file (Web)
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = uri;
        link.download = `qrcode_${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        Alert.alert('Success', 'QR Code saved to your downloads!');
      } else if (Platform.OS === 'android' || Platform.OS === 'ios') {
        await MediaLibrary.saveToLibraryAsync(uri);
        Alert.alert('Success', 'QR Code saved to your gallery!');
      } else {
         Alert.alert('Download', 'Saving is mainly supported on iOS/Android and Web.');
      }
      setIsSaving(false);
    } catch (error) {
      console.error(error);
      setIsSaving(false);
      Alert.alert('Error', 'Failed to save QR code.');
    }
  };

  const colors = {
    background: isDark ? '#121212' : '#F7F9FC',
    card: isDark ? '#1E1E1E' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#333333',
    textMuted: isDark ? '#A0A0A0' : '#888888',
    primary: '#4361EE',
    border: isDark ? '#333333' : '#E0E0E0',
    error: '#FF4D4D',
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>QR Generator</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>Create and save beautifully customized QR codes.</Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.text }]}>Enter URL</Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: url.length > 0 && !isValidUrl ? colors.error : colors.border,
                  backgroundColor: isDark ? '#2C2C2C' : '#F0F4F8'
                }
              ]}
              placeholder="https://example.com"
              placeholderTextColor={colors.textMuted}
              value={url}
              onChangeText={handleUrlChange}
              autoCapitalize="none"
              keyboardType="url"
            />
            {url.length > 0 && !isValidUrl && (
              <Text style={styles.errorText}>Please enter a valid Web URL.</Text>
            )}

            <View style={styles.qrContainer}>
              {isValidUrl ? (
                <View ref={viewShotRef} collapsable={false} style={styles.qrWrapper}>
                  <QRCode
                    value={url.trim()}
                    size={qrSize}
                    color={fgColor}
                    backgroundColor={bgColor}
                  />
                </View>
              ) : (
                <View style={[styles.placeholderQr, { width: qrSize, height: qrSize, backgroundColor: isDark ? '#333' : '#EAEAEA' }]}>
                  <Ionicons name="qr-code-outline" size={qrSize * 0.4} color={colors.textMuted} />
                  <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
                    {url.length === 0 ? "QR code will appear here" : "Invalid URL"}
                  </Text>
                </View>
              )}
            </View>

            {/* Customization Options */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Customize</Text>
            
            <View style={styles.row}>
              <View style={styles.settingGroup}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>QR Color</Text>
                <View style={styles.colorToggles}>
                  <TouchableOpacity
                    style={[styles.colorBtn, fgColor === '#000000' && styles.colorBtnActive, { backgroundColor: '#000000' }]}
                    onPress={() => setFgColor('#000000')}
                  />
                  <TouchableOpacity
                    style={[styles.colorBtn, fgColor === '#FFFFFF' && styles.colorBtnActive, { backgroundColor: '#E0E0E0' }]}
                    onPress={() => setFgColor('#FFFFFF')}
                  />
                  <TouchableOpacity
                    style={[styles.colorBtn, fgColor === '#4361EE' && styles.colorBtnActive, { backgroundColor: '#4361EE' }]}
                    onPress={() => setFgColor('#4361EE')}
                  />
                </View>
              </View>

              <View style={styles.settingGroup}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>Background</Text>
                <View style={styles.colorToggles}>
                  <TouchableOpacity
                    style={[styles.colorBtn, bgColor === '#FFFFFF' && styles.colorBtnActive, { backgroundColor: '#E0E0E0' }]}
                    onPress={() => setBgColor('#FFFFFF')}
                  />
                  <TouchableOpacity
                    style={[styles.colorBtn, bgColor === '#000000' && styles.colorBtnActive, { backgroundColor: '#000000' }]}
                    onPress={() => setBgColor('#000000')}
                  />
                </View>
              </View>
            </View>

            <View style={styles.sliderContainer}>
              <View style={styles.sliderHeader}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>Size</Text>
                <Text style={[styles.sizeValue, { color: colors.primary }]}>{Math.round(qrSize)}px</Text>
              </View>
              <Slider
                style={{ width: '100%', height: 40 }}
                minimumValue={100}
                maximumValue={300}
                value={qrSize}
                onValueChange={setQrSize}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.border}
                thumbTintColor={colors.primary}
              />
            </View>

            <TouchableOpacity 
              style={[styles.downloadBtn, { backgroundColor: isValidUrl ? colors.primary : colors.border }]}
              disabled={!isValidUrl || isSaving}
              onPress={handleDownload}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Ionicons name="download-outline" size={20} color="#FFF" />
                  <Text style={styles.downloadBtnText}>Save to Gallery</Text>
                </>
              )}
            </TouchableOpacity>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
    marginTop: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 6,
    fontWeight: '500',
  },
  card: {
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    height: 54,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 4,
  },
  errorText: {
    color: '#FF4D4D',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  qrContainer: {
    alignItems: 'center',
    marginVertical: 30,
    minHeight: 200,
    justifyContent: 'center',
  },
  qrWrapper: {
    padding: 16,
    backgroundColor: '#FFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  placeholderQr: {
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#CCC',
  },
  placeholderText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  settingGroup: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  colorToggles: {
    flexDirection: 'row',
    gap: 12,
  },
  colorBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorBtnActive: {
    borderColor: '#4361EE',
    transform: [{ scale: 1.15 }],
  },
  sliderContainer: {
    marginBottom: 30,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sizeValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  downloadBtn: {
    flexDirection: 'row',
    height: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4361EE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    gap: 8,
  },
  downloadBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
