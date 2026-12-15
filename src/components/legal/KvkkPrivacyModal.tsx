import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Cloud,
  Database,
  FileCheck2,
  Handshake,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing } from '../../theme/theme';
import { TelemetryBadge, TelemetryButton } from '../ui';

interface KvkkPrivacyModalProps {
  visible: boolean;
  onClose: () => void;
}

const KVKK_SECTIONS = [
  {
    id: 'm10',
    badge: 'MADDE 10',
    title: '1. Veri Sorumlusu ve Kapsam',
    icon: FileCheck2,
    body:
      'Nodework Orbital CRM kapsamında veri sorumlusu sıfatıyla; 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca kimlik bilgileriniz (ad-soyad, unvan, kurum), iletişim verileriniz (e-posta, sosyal medya/kartvizit OCR verileri), etkinlik check-in ve konum doğrulama kayıtlarınız (GPS & Session Verification) ile yalnızca sizin erişiminize açık özel ağ notlarınız (Private Vault / Relationship Dossier) hukuka ve dürüstlük kurallarına uygun olarak işlenmektedir.',
  },
  {
    id: 'bilateral',
    badge: 'PRIVACY BY DESIGN',
    title: '2. Çift Taraflı Rıza Mimarisi (Bilateral Handshake)',
    icon: Handshake,
    body:
      'Nodework, gizlilik öncelikli (privacy-by-design) bir mimariyle tasarlanmıştır. İki kullanıcı arasında karşılıklı QR/NFC el sıkışması (Bilateral Handshake) veya açık etkinlik etkileşimi gerçekleşmeden hiçbir kişisel iletişim veriniz üçüncü taraflara veya diğer kullanıcılara açılmaz. Private Vault notlarınız PostgreSQL Satır Düzeyinde Güvenlik (RLS) politikalarıyla yalnızca kendi hesabınız tarafından görüntülenebilir.',
  },
  {
    id: 'purpose',
    badge: 'AMAÇ & SAKLAMA',
    title: '3. Veri İşleme Amaçları ve Saklama Süresi',
    icon: Database,
    body:
      'Kişisel verileriniz; profesyonel etkinlik bağlantılarının yönetimi, dijital kartvizit OCR aktarımı, etkinlik katılımcı doğrulaması ve kişisel CRM ilişki takibi amaçlarıyla işlenir. Kullanıcı hesabınızı sildiğinizde veya KVKK Madde 11 kapsamında silme talebinde bulunduğunuzda, tüm profil verileriniz, bağlantı düğümleriniz ve özel notlarınız sistemden kalıcı olarak silinir veya anonimleştirilir.',
  },
  {
    id: 'm9',
    badge: 'MADDE 9',
    title: '4. Yurt Dışı Bulut Altyapısı Bilgilendirmesi',
    icon: Cloud,
    body:
      'Uygulama verileri; aktarım sırasında (TLS) ve depolama aşamasında şifrelenmiş olarak yurt dışında konumlandırılmış Supabase bulut sunucularında barındırılmaktadır. Hesap oluşturma aşamasında vereceğiniz açık rıza ile kişisel verilerinizin 6698 sayılı KVKK Madde 9 kapsamında bu bulut altyapısına aktarılmasına ve güvenli şekilde saklanmasına onay vermiş olursunuz.',
  },
  {
    id: 'm11',
    badge: 'MADDE 11',
    title: '5. İlgili Kişinin Hakları',
    icon: Scale,
    body:
      'KVKK Madde 11 uyarınca dilediğiniz zaman; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, verilerin işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, eksik veya yanlış işlenmiş verilerin düzeltilmesini isteme, kişisel verilerinizin silinmesini veya yok edilmesini talep etme ve verdiğiniz açık rızayı her zaman geri çekme haklarına sahipsiniz.',
  },
] as const;

export function KvkkPrivacyModal({ visible, onClose }: KvkkPrivacyModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdropWrap}>
        {/* Separate sibling overlay so scrolling inside the modal card is never blocked */}
        <Pressable style={styles.backdropDismiss} onPress={onClose} />

        <View style={styles.sheet}>
          {/* Fixed Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
              <View style={styles.badgeRow}>
                <TelemetryBadge
                  label="6698 SAYILI KVKK"
                  tone="cyan"
                  icon={<ShieldCheck size={10} color={colors.accentCyan} />}
                />
                <TelemetryBadge label="BILATERAL PRIVACY" tone="neutral" />
              </View>
              <Text
                style={styles.title}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
              >
                KVKK Aydınlatma Metni & Gizlilik Merkezi
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="KVKK penceresini kapat"
              style={styles.closeBtn}
            >
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Bounded ScrollView */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
            {KVKK_SECTIONS.map((section) => {
              const IconComp = section.icon;
              return (
                <View key={section.id} style={styles.sectionCard}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionIconBox}>
                      <IconComp size={14} color="#D8B4FE" />
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text style={styles.sectionBadge}>{section.badge}</Text>
                      <Text style={styles.sectionTitle}>{section.title}</Text>
                    </View>
                  </View>
                  <Text style={styles.sectionBody}>{section.body}</Text>
                </View>
              );
            })}

            <View style={styles.footerNote}>
              <Text style={styles.footerNoteText}>
                KVKK Madde 11 kapsamındaki talepleriniz ve veri silme başvurularınız için uygulama içi profil ayarlarından veya privacy@nodework.app üzerinden bize ulaşabilirsiniz.
              </Text>
            </View>

            <TelemetryButton
              label="OKUDUM, KAPAT"
              onPress={onClose}
              variant="cyan"
              size="md"
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdropWrap: {
    flex: 1,
    backgroundColor: 'rgba(6, 10, 18, 0.80)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '82%',
    backgroundColor: 'rgba(19, 27, 46, 0.97)',
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.42)',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPearlescent,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 17,
    lineHeight: 22,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 28,
    gap: spacing.sm + 2,
  },
  sectionCard: {
    backgroundColor: 'rgba(11, 16, 27, 0.58)',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionIconBox: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    backgroundColor: 'rgba(168, 85, 247, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBadge: {
    fontFamily: fonts.mono,
    fontSize: 9.5,
    letterSpacing: 0.7,
    color: '#D8B4FE',
  },
  sectionTitle: {
    fontFamily: fonts.heading,
    fontSize: 14,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  sectionBody: {
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  footerNote: {
    padding: spacing.sm + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(165, 216, 230, 0.22)',
    backgroundColor: 'rgba(165, 216, 230, 0.06)',
  },
  footerNoteText: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    lineHeight: 16,
    color: colors.textSecondary,
  },
});
