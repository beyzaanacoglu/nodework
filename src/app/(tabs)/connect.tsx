import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import QRCode from 'react-native-qrcode-svg';
import {
  Camera,
  Check,
  Image as ImageIcon,
  KeyRound,
  QrCode,
  ScanLine,
  ShieldCheck,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing, typography } from '../../theme/theme';
import {
  TelemetryBadge,
  TelemetryButton,
  TelemetryCard,
  TelemetryInput,
  TelemetryModal,
} from '../../components/ui';
import { useHandshake } from '../../hooks/useHandshake';
import { useOCRScanner } from '../../hooks/useOCRScanner';
import { useEventArena } from '../../hooks/useEventArena';
import { useAuthStore } from '../../store/useAuthStore';
import {
  BASE_POINTS,
  classifySeniority,
  SENIORITY_MULTIPLIERS,
} from '../../services/eventArenaService';
import { useEventArenaStore } from '../../store/useEventArenaStore';

type ConnectMode = 'qr' | 'code' | 'ocr';

export default function ConnectScreen() {
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const { activeEvent, recordOCRCard } = useEventArena();
  const handshake = useHandshake();
  const ocr = useOCRScanner();

  const [mode, setMode] = useState<ConnectMode>('qr');
  const [meetingContext, setMeetingContext] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraPerm, requestCameraPerm] = useCameraPermissions();

  // Editable OCR card fields
  const [cardName, setCardName] = useState('');
  const [cardTitle, setCardTitle] = useState('');
  const [cardCompany, setCardCompany] = useState('');
  const [cardEmail, setCardEmail] = useState('');
  const [cardPhone, setCardPhone] = useState('');
  const [cardLinkedin, setCardLinkedin] = useState('');
  const [cardNote, setCardNote] = useState('');
  const [savingCard, setSavingCard] = useState(false);

  const openQRScanner = async () => {
    if (!cameraPerm?.granted) {
      const res = await requestCameraPerm();
      if (!res.granted) {
        Alert.alert('Camera Required', 'Grant camera permission to scan Nodework QR codes.');
        return;
      }
    }
    setScannerOpen(true);
  };

  const handleQRScanned = async (data: string) => {
    setScannerOpen(false);
    if (isDemoMode) {
      Alert.alert('Demo Handshake', 'Bilateral QR handshake simulated! Both devices confirmed.');
      return;
    }
    try {
      await handshake.joinByQR(data);
    } catch (err) {
      Alert.alert('QR Error', err instanceof Error ? err.message : 'Invalid QR code.');
    }
  };

  const handleOCRScan = async (source: 'camera' | 'gallery') => {
    const parsed = source === 'camera' ? await ocr.scanFromCamera() : await ocr.scanFromGallery();
    if (parsed) {
      setCardName(parsed.fullName ?? '');
      setCardTitle(parsed.title ?? '');
      setCardCompany(parsed.company ?? '');
      setCardEmail(parsed.email ?? '');
      setCardPhone(parsed.phone ?? '');
      setCardLinkedin(parsed.linkedinUrl ?? '');
    }
  };

  const detectedSeniority = classifySeniority(cardTitle);
  const estimatedPoints =
    Math.round(BASE_POINTS.ocr_scan * SENIORITY_MULTIPLIERS[detectedSeniority]) +
    (cardNote.trim() ? 5 : 0);

  const handleSaveCard = async () => {
    if (!cardName.trim()) {
      Alert.alert('Name Required', 'Enter or scan the contact name first.');
      return;
    }
    setSavingCard(true);
    try {
      if (isDemoMode) {
        const state = useEventArenaStore.getState();
        useEventArenaStore.setState({
          scannedContacts: [
            {
              id: `scan_${Date.now()}`,
              cardHash: `demo_${Date.now()}`,
              fullName: cardName.trim(),
              title: cardTitle.trim(),
              company: cardCompany.trim(),
              email: cardEmail.trim(),
              phone: cardPhone.trim(),
              linkedinUrl: cardLinkedin.trim(),
              seniority: detectedSeniority,
              eventId: activeEvent?.id,
              eventName: activeEvent?.name,
              personalNotes: cardNote.trim(),
              pointsAwarded: activeEvent ? estimatedPoints : 0,
              createdAt: Date.now(),
            },
            ...state.scannedContacts,
          ],
        });
        Alert.alert(
          'Card Saved & Scored!',
          activeEvent
            ? `+${estimatedPoints} PTS awarded in ${activeEvent.name} (${detectedSeniority.toUpperCase()})`
            : 'Saved to your Scanned Contacts directory.'
        );
      } else {
        const res = await recordOCRCard(
          {
            rawText: ocr.result?.rawText ?? `${cardName}\n${cardTitle}\n${cardCompany}`,
            fullName: cardName.trim(),
            title: cardTitle.trim(),
            company: cardCompany.trim(),
            email: cardEmail.trim(),
            phone: cardPhone.trim(),
            linkedinUrl: cardLinkedin.trim(),
            confidence: ocr.result?.confidence ?? 'medium',
          },
          cardNote
        );
        const pts = res.scoreBreakdown?.totalPoints ?? 0;
        Alert.alert(
          'Card Saved',
          res.scoreBreakdown?.alreadyScored
            ? 'Saved! (Already scored in this event — anti-spam active.)'
            : pts > 0
              ? `Saved & +${pts} PTS scored in ${activeEvent?.name}!`
              : 'Saved to your Scanned Contacts directory.'
        );
      }
      setCardName('');
      setCardTitle('');
      setCardCompany('');
      setCardEmail('');
      setCardPhone('');
      setCardLinkedin('');
      setCardNote('');
      ocr.reset();
    } catch (err) {
      Alert.alert('Save Error', err instanceof Error ? err.message : 'Failed to save card.');
    } finally {
      setSavingCard(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={typography.telemetryLabel}>AUTHENTIC PROTOCOL // BILATERAL</Text>
            <Text style={typography.h1}>Establish Node</Text>
          </View>
          <TelemetryBadge
            label={activeEvent ? `ARENA: ${activeEvent.code}` : 'GPS AUTO-TAG'}
            tone={activeEvent ? 'crimson' : 'cyan'}
          />
        </View>

        {/* Mode Switcher */}
        <View style={styles.modeBar}>
          {(
            [
              { key: 'qr', label: 'QR SYNC', icon: QrCode },
              { key: 'code', label: '6-DIGIT', icon: KeyRound },
              { key: 'ocr', label: 'CARD OCR', icon: ScanLine },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <Pressable
              key={key}
              onPress={() => setMode(key)}
              style={[styles.modeBtn, mode === key && styles.modeBtnActive]}
            >
              <Icon
                size={14}
                color={mode === key ? colors.accentCyan : colors.textSecondary}
              />
              <Text
                style={[
                  typography.telemetryLabel,
                  mode === key && { color: colors.accentCyan },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* MODE 1: BILATERAL QR HANDSHAKE */}
        {mode === 'qr' ? (
          <TelemetryCard accent="cyan">
            <View style={{ gap: spacing.md }}>
              <View style={styles.rowBetween}>
                <Text style={typography.telemetryLabel}>MUTUAL QR HANDSHAKE</Text>
                <TelemetryBadge
                  label="NO UNILATERAL ADDS"
                  tone="neutral"
                  icon={<ShieldCheck size={10} color={colors.textSecondary} />}
                />
              </View>

              {!handshake.session ? (
                <>
                  <TelemetryInput
                    label="MEETING CONTEXT (OPTIONAL)"
                    value={meetingContext}
                    onChangeText={setMeetingContext}
                    placeholder="Tech Summit Keynote / Campus Lab"
                  />
                  <TelemetryButton
                    label="GENERATE LIVE HANDSHAKE QR"
                    onPress={() => {
                      if (isDemoMode) {
                        Alert.alert(
                          'Demo Mode',
                          'Connect Firebase in .env to run real two-phone QR handshakes.'
                        );
                        return;
                      }
                      handshake.startSession('qr', meetingContext);
                    }}
                    loading={handshake.loading}
                    variant="cyan"
                    size="lg"
                  />
                  <TelemetryButton
                    label="SCAN PEER QR CODE"
                    onPress={openQRScanner}
                    variant="carbon"
                    icon={<Camera size={14} color={colors.textPrimary} />}
                  />
                </>
              ) : (
                <View style={{ alignItems: 'center', gap: spacing.md }}>
                  {handshake.qrPayload ? (
                    <View style={styles.qrFrame}>
                      <QRCode
                        value={handshake.qrPayload}
                        size={180}
                        backgroundColor="#FFFFFF"
                        color="#080A0E"
                      />
                    </View>
                  ) : null}

                  <Text style={typography.telemetryLabel}>SHARED 6-DIGIT BACKUP CODE</Text>
                  <Text style={styles.bigCode}>{handshake.session.code}</Text>

                  <TelemetryBadge
                    label={`STATUS: ${handshake.session.status.toUpperCase()}`}
                    tone={handshake.session.status === 'completed' ? 'cyan' : 'crimson'}
                  />

                  {handshake.session.status === 'matched' ? (
                    <TelemetryButton
                      label={handshake.myApproved ? 'WAITING FOR PEER APPROVAL...' : 'CONFIRM MUTUAL CONNECTION'}
                      onPress={handshake.approve}
                      disabled={handshake.myApproved}
                      variant="cyan"
                      icon={<Check size={14} color={colors.accentCyan} />}
                    />
                  ) : null}

                  <TelemetryButton
                    label={handshake.session.status === 'completed' ? 'DONE // NEW SESSION' : 'CANCEL SESSION'}
                    onPress={handshake.session.status === 'completed' ? handshake.reset : handshake.cancel}
                    variant="ghost"
                    size="sm"
                  />
                </View>
              )}
            </View>
          </TelemetryCard>
        ) : null}

        {/* MODE 2: 6-DIGIT SHARED CODE */}
        {mode === 'code' ? (
          <TelemetryCard accent="cyan">
            <View style={{ gap: spacing.md }}>
              <Text style={typography.telemetryLabel}>ENTER PEER 6-DIGIT HANDSHAKE CODE</Text>
              <TelemetryInput
                label="6-DIGIT CODE"
                value={codeInput}
                onChangeText={setCodeInput}
                placeholder="482910"
                keyboardType="number-pad"
                maxLength={6}
              />
              <TelemetryButton
                label="JOIN & REQUEST APPROVAL"
                onPress={async () => {
                  if (isDemoMode) {
                    Alert.alert('Demo Mode', `Simulated joining code ${codeInput}.`);
                    return;
                  }
                  try {
                    await handshake.joinByCode(codeInput);
                    setMode('qr');
                  } catch (err) {
                    Alert.alert('Code Error', err instanceof Error ? err.message : 'Invalid code.');
                  }
                }}
                loading={handshake.loading}
                variant="cyan"
                size="lg"
              />
            </View>
          </TelemetryCard>
        ) : null}

        {/* MODE 3: OCR BUSINESS CARD / BADGE SCANNER */}
        {mode === 'ocr' ? (
          <View style={{ gap: spacing.md }}>
            <TelemetryCard accent="crimson">
              <View style={{ gap: spacing.sm }}>
                <View style={styles.rowBetween}>
                  <Text style={typography.telemetryLabel}>OCR BUSINESS CARD & BADGE READER</Text>
                  <TelemetryBadge
                    label={`${detectedSeniority.toUpperCase()} · +${estimatedPoints} PTS`}
                    tone={detectedSeniority === 'c_level' ? 'crimson' : 'cyan'}
                  />
                </View>
                <Text style={typography.bodyMuted}>
                  Photograph a name badge or business card to auto-extract contact telemetry and score in your active Event Arena.
                </Text>
                <View style={styles.ocrActions}>
                  <TelemetryButton
                    label={ocr.scanning ? 'SCANNING...' : 'CAMERA SCAN'}
                    onPress={() => handleOCRScan('camera')}
                    loading={ocr.scanning}
                    variant="crimson"
                    style={{ flex: 1 }}
                    icon={<Camera size={13} color={colors.accentCrimson} />}
                  />
                  <TelemetryButton
                    label="GALLERY"
                    onPress={() => handleOCRScan('gallery')}
                    disabled={ocr.scanning}
                    variant="carbon"
                    style={{ flex: 1 }}
                    icon={<ImageIcon size={13} color={colors.textPrimary} />}
                  />
                </View>
                {ocr.error ? (
                  <Text style={[typography.telemetryMeta, { color: colors.accentCrimson }]}>
                    {ocr.error}
                  </Text>
                ) : null}
              </View>
            </TelemetryCard>

            <TelemetryCard>
              <View style={{ gap: spacing.md }}>
                <Text style={typography.telemetryLabel}>EXTRACTED TELEMETRY FIELDS</Text>
                <TelemetryInput label="FULL NAME" value={cardName} onChangeText={setCardName} placeholder="Hakan Aydın" />
                <TelemetryInput
                  label="TITLE / ROLE (AUTO-DETECTS C-LEVEL x3)"
                  value={cardTitle}
                  onChangeText={setCardTitle}
                  placeholder="CEO / Engineering Manager"
                />
                <TelemetryInput label="COMPANY" value={cardCompany} onChangeText={setCardCompany} placeholder="NovaCloud Ventures" />
                <TelemetryInput label="EMAIL" value={cardEmail} onChangeText={setCardEmail} placeholder="hakan@novacloud.vc" autoCapitalize="none" />
                <TelemetryInput label="PHONE" value={cardPhone} onChangeText={setCardPhone} placeholder="+90 533 000 00 00" keyboardType="phone-pad" />
                <TelemetryInput label="LINKEDIN URL" value={cardLinkedin} onChangeText={setCardLinkedin} placeholder="https://linkedin.com/in/..." autoCapitalize="none" />
                <TelemetryInput
                  label="PRIVATE NOTE (+5 DEPTH BONUS)"
                  value={cardNote}
                  onChangeText={setCardNote}
                  placeholder="Met after panel — interested in mobile prototype"
                  multiline
                />
                <TelemetryButton
                  label={activeEvent ? `SAVE & SCORE +${estimatedPoints} PTS` : 'SAVE TO SCANNED DIRECTORY'}
                  onPress={handleSaveCard}
                  loading={savingCard}
                  variant="cyan"
                  size="lg"
                />
              </View>
            </TelemetryCard>
          </View>
        ) : null}
      </ScrollView>

      {/* Live QR Scanner Modal */}
      <TelemetryModal
        visible={scannerOpen}
        title="Scan Nodework QR"
        subtitle="POINT CAMERA AT PEER'S HANDSHAKE CODE"
        onClose={() => setScannerOpen(false)}
      >
        <View style={styles.cameraWrap}>
          <CameraView
            style={StyleSheet.absoluteFill}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => handleQRScanned(data)}
          />
        </View>
      </TelemetryModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgObsidian },
  scroll: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modeBar: {
    flexDirection: 'row',
    backgroundColor: colors.bgCarbon,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
    padding: 3,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: radii.xs,
  },
  modeBtnActive: {
    backgroundColor: colors.cyanGlow,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  qrFrame: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.sm,
    borderWidth: 2,
    borderColor: colors.accentCyan,
  },
  bigCode: {
    fontFamily: fonts.mono,
    fontSize: 30,
    letterSpacing: 6,
    color: colors.accentCyan,
    fontVariant: ['tabular-nums'],
  },
  ocrActions: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  cameraWrap: {
    height: 280,
    borderRadius: radii.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.accentCyan,
  },
});
