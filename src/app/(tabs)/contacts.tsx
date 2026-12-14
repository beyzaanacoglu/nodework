import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowUpRight,
  Bell,
  ExternalLink,
  MapPin,
  Search,
} from 'lucide-react-native';
import { colors, radii, spacing, typography } from '../../theme/theme';
import {
  OrbitalAvatar,
  TelemetryBadge,
  TelemetryButton,
  TelemetryCard,
  TelemetryInput,
} from '../../components/ui';
import { useNetworkStore } from '../../store/useNetworkStore';
import { useEventArenaStore } from '../../store/useEventArenaStore';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { classifySeniority } from '../../services/eventArenaService';
import { openLinkedInProfile } from '../../services/notificationService';

export default function ContactsDirectoryScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const searchQuery = useNetworkStore((s) => s.searchQuery);
  const setSearchQuery = useNetworkStore((s) => s.setSearchQuery);
  const getFilteredNodes = useNetworkStore((s) => s.getFilteredNodes);
  const smartNudges = useNetworkStore((s) => s.smartNudges);
  const scannedContacts = useEventArenaStore((s) => s.scannedContacts);

  const [section, setSection] = useState<'nodes' | 'scanned'>('nodes');
  const nodes = getFilteredNodes();

  const filteredScanned = scannedContacts.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [c.fullName, c.title, c.company, c.email, c.eventName]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: layout.topHeaderPadding,
            paddingHorizontal: layout.horizontalPadding,
            paddingBottom: layout.tabScrollBottomPadding,
            maxWidth: layout.contentMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={typography.telemetryLabel} numberOfLines={1}>
              NETWORK DIRECTORY // INDEX
            </Text>
            <Text
              style={[typography.h1, { fontSize: layout.h1FontSize }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              All Nodes
            </Text>
          </View>
          <TelemetryBadge
            label={`${nodes.length + scannedContacts.length} TOTAL`}
            tone="cyan"
          />
        </View>

        {/* Search Input */}
        <View style={styles.searchWrap}>
          <Search size={14} color={colors.textSecondary} style={styles.searchIcon} />
          <View style={{ flex: 1 }}>
            <TelemetryInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search name, company, venue, or tag..."
              style={{ paddingLeft: 34 }}
            />
          </View>
        </View>

        {/* Smart Follow-Up Nudges */}
        {smartNudges.length > 0 ? (
          <TelemetryCard accent="crimson">
            <View style={{ gap: spacing.sm }}>
              <View style={styles.rowBetween}>
                <View style={styles.inlineRow}>
                  <Bell size={13} color={colors.accentCrimson} />
                  <Text style={[typography.telemetryLabel, { color: colors.accentCrimson }]}>
                    SMART FOLLOW-UP NUDGE
                  </Text>
                </View>
                <TelemetryBadge label={`${smartNudges.length} PENDING`} tone="crimson" />
              </View>
              <Text style={typography.h3}>{smartNudges[0].title}</Text>
              <Text style={typography.bodyMuted}>{smartNudges[0].body}</Text>
              <View style={styles.inlineRow}>
                <TelemetryButton
                  label="OPEN LINKEDIN"
                  onPress={() =>
                    openLinkedInProfile(smartNudges[0].peerLinkedinUrl, smartNudges[0].peerName)
                  }
                  variant="crimson"
                  size="sm"
                  icon={<ExternalLink size={11} color={colors.accentCrimson} />}
                />
                <TelemetryButton
                  label="VIEW DOSSIER"
                  onPress={() => router.push(`/contact/${smartNudges[0].connectionId}`)}
                  variant="carbon"
                  size="sm"
                />
              </View>
            </View>
          </TelemetryCard>
        ) : null}

        {/* Section Switch */}
        <View style={styles.segment}>
          <Pressable
            onPress={() => setSection('nodes')}
            style={[styles.segBtn, section === 'nodes' && styles.segActive]}
          >
            <Text
              style={[
                typography.telemetryLabel,
                section === 'nodes' && { color: colors.accentCyan },
              ]}
            >
              BILATERAL NODES ({nodes.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSection('scanned')}
            style={[styles.segBtn, section === 'scanned' && styles.segActive]}
          >
            <Text
              style={[
                typography.telemetryLabel,
                section === 'scanned' && { color: colors.accentCyan },
              ]}
            >
              OCR CARDS ({scannedContacts.length})
            </Text>
          </Pressable>
        </View>

        {/* Bilateral Connections List */}
        {section === 'nodes' ? (
          <View style={{ gap: spacing.sm }}>
            {nodes.map((node) => {
              const isCLevel = classifySeniority(node.peer.title) === 'c_level';
              return (
                <Pressable
                  key={node.connectionId}
                  onPress={() => router.push(`/contact/${node.connectionId}`)}
                >
                  <TelemetryCard accent={isCLevel ? 'crimson' : 'titanium'} padded={false}>
                    <View style={styles.row}>
                      <OrbitalAvatar
                        name={node.peer.displayName}
                        photoUrl={node.peer.photoUrl}
                        size={44}
                        ringColor={isCLevel ? colors.accentCrimson : colors.accentCyan}
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.inlineRow}>
                          <Text style={typography.planetTitle} numberOfLines={1}>
                            {node.peer.displayName}
                          </Text>
                          {isCLevel ? <TelemetryBadge label="C-LVL" tone="crimson" /> : null}
                        </View>
                        <Text style={typography.telemetryMeta} numberOfLines={1}>
                          {[node.peer.title, node.peer.company].filter(Boolean).join(' · ')}
                        </Text>
                        <View style={styles.inlineRow}>
                          <MapPin size={10} color={colors.accentCyan} />
                          <Text style={typography.telemetryMeta} numberOfLines={1}>
                            {node.connection.meetingLocation?.formattedAddress ||
                              node.connection.meetingContext ||
                              'Verified Connection'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.rightCol}>
                        <Text style={[typography.telemetryValue, { color: colors.accentCyan }]}>
                          {node.warmthScore}%
                        </Text>
                        <ArrowUpRight size={14} color={colors.textSecondary} />
                      </View>
                    </View>
                  </TelemetryCard>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {filteredScanned.map((card) => (
              <TelemetryCard
                key={card.id}
                accent={card.seniority === 'c_level' ? 'crimson' : 'titanium'}
              >
                <View style={{ gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <Text style={typography.h3}>{card.fullName}</Text>
                    <TelemetryBadge
                      label={
                        card.pointsAwarded > 0
                          ? `+${card.pointsAwarded} PTS`
                          : card.seniority.toUpperCase()
                      }
                      tone={card.seniority === 'c_level' ? 'crimson' : 'cyan'}
                    />
                  </View>
                  <Text style={typography.telemetryMeta}>
                    {[card.title, card.company].filter(Boolean).join(' · ')}
                  </Text>
                  {card.email ? <Text style={typography.telemetryMeta}>{card.email}</Text> : null}
                  {card.phone ? <Text style={typography.telemetryMeta}>{card.phone}</Text> : null}
                  {card.personalNotes ? (
                    <Text style={typography.body}>{card.personalNotes}</Text>
                  ) : null}
                  {card.linkedinUrl ? (
                    <TelemetryButton
                      label="OPEN LINKEDIN"
                      onPress={() => openLinkedInProfile(card.linkedinUrl, card.fullName)}
                      variant="carbon"
                      size="sm"
                      icon={<ExternalLink size={11} color={colors.accentCyan} />}
                    />
                  ) : null}
                </View>
              </TelemetryCard>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgObsidian },
  scroll: { paddingTop: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  searchWrap: { position: 'relative', flexDirection: 'row', alignItems: 'center' },
  searchIcon: { position: 'absolute', left: 12, zIndex: 2 },
  rowBetween: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inlineRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.bgCarbon,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
    padding: 3,
  },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: radii.xs },
  segActive: {
    backgroundColor: colors.cyanGlow,
    borderWidth: 1,
    borderColor: colors.cyanBorder,
  },
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
  rightCol: { alignItems: 'flex-end', gap: 4 },
});
