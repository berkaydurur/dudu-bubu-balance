import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows } from '../constants/theme';
import { BankType, CardItem, ParsedStatementItem, PartnerId, StatementParseResult, Transaction } from '../types';
import { sampleBankStatements } from '../constants/mockData';
import { parseRawStatementText } from '../services/ocrService';
import { formatCurrency } from '../services/budgetService';
import { MascotImages } from './DuduBubuMascots';
import { BankVectorIcon, PartnerVectorIcon } from './CustomIcons';

interface Props {
  visible: boolean;
  cards: CardItem[];
  preselectedCard?: CardItem | null;
  onClose: () => void;
  onImportTransactions: (transactions: Transaction[]) => void;
}

export const OCRScannerModal: React.FC<Props> = ({
  visible,
  cards,
  onClose,
  onImportTransactions,
}) => {
  const [selectedBankKey, setSelectedBankKey] = useState<string>('garanti');
  const [statementText, setStatementText] = useState<string>(sampleBankStatements.garanti.rawTextPreview || '');
  const [startDate, setStartDate] = useState<string>('2026-09-15');
  const [endDate, setEndDate] = useState<string>('2026-10-15');
  const [parseResult, setParseResult] = useState<StatementParseResult>(sampleBankStatements.garanti);
  const [items, setItems] = useState<ParsedStatementItem[]>(sampleBankStatements.garanti.items);
  const [selectedCardId] = useState<string>(cards[0]?.id || '');
  const [showRawInput, setShowRawInput] = useState<boolean>(false);

  const handleUploadFile = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      setShowRawInput(true);
      Alert.alert('Bilgi', 'Ekstre metnini aşağıdaki alana yapıştırıp Tarat butonuna basabilirsiniz.');
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.csv,.pdf';
    input.onchange = async (e: any) => {
      const file = e.target?.files?.[0];
      if (!file) return;
      try {
        const buffer = await file.arrayBuffer();
        let text = new TextDecoder('utf-8').decode(buffer);
        // Basic readable text extraction if PDF binary
        if (file.name.toLowerCase().endsWith('.pdf')) {
          const matches = text.match(/\(([^()]{3,})\)/g);
          if (matches && matches.length > 0) {
            text = matches.map((m) => m.slice(1, -1)).join('\n');
          }
        }
        setStatementText(text);
        setShowRawInput(true);
        const res = parseRawStatementText(text, { startDate, endDate });
        setParseResult(res);
        setItems(res.items.map((i) => ({ ...i, selected: true })));
        Alert.alert('Dosya Okundu', `${file.name} içerisinden ${res.items.length} kalem ayrıştırıldı.`);
      } catch {
        Alert.alert('Hata', 'Dosya okunamadı. Metni kopyalayıp yapıştırmayı deneyin.');
      }
    };
    input.click();
  };

  const handleSelectSampleBank = (bankKey: string) => {
    setSelectedBankKey(bankKey);
    const template = sampleBankStatements[bankKey];
    if (template) {
      setStatementText(template.rawTextPreview || '');
      setStartDate(template.startDate);
      setEndDate(template.endDate);
      setParseResult(template);
      setItems(template.items.map((i) => ({ ...i, selected: true })));
    }
  };

  const handleApplyFilter = () => {
    const res = parseRawStatementText(statementText, { startDate, endDate });
    setParseResult(res);
    setItems(res.items.map((i) => ({ ...i, selected: true })));
  };

  const handleToggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, selected: !i.selected } : i))
    );
  };

  const handleToggleAll = (select: boolean) => {
    setItems((prev) => prev.map((i) => ({ ...i, selected: select })));
  };

  const handleChangeAssignment = (id: string, assignedTo: PartnerId | 'joint') => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, assignedTo } : i))
    );
  };

  const handleConfirmImport = () => {
    const selectedItems = items.filter((i) => i.selected);
    if (selectedItems.length === 0) {
      Alert.alert('Uyarı', 'Lütfen bütçeye eklemek için en az bir işlem seçin.');
      return;
    }

    const newTransactions: Transaction[] = selectedItems.map((item) => {
      const isInterest = item.type === 'interest_fee';

      let duduAmount = item.amount / 2;
      let bubuAmount = item.amount / 2;
      let splitType: any = 'equal';

      if (item.assignedTo === 'dudu') {
        duduAmount = item.amount;
        bubuAmount = 0;
        splitType = 'dudu_100';
      } else if (item.assignedTo === 'bubu') {
        duduAmount = 0;
        bubuAmount = item.amount;
        splitType = 'bubu_100';
      }

      return {
        id: `imported-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        title: item.description,
        amount: item.amount,
        type: isInterest ? 'interest_fee' : 'expense',
        category: item.category,
        categoryLabel: isInterest ? 'Faiz & Finansal Gider' : item.category,
        paidBy: item.assignedTo,
        split: {
          type: splitType,
          duduAmount,
          bubuAmount,
        },
        cardId: selectedCardId,
        date: item.date,
        isInterestOrFee: isInterest,
        note: `OCR Ekstre (${parseResult.bankName})`,
      };
    });

    onImportTransactions(newTransactions);
    Alert.alert(
      'Aktarım Tamamlandı',
      `${newTransactions.length} adet ekstre hareketi ortak bütçenize eklendi.`
    );
    onClose();
  };

  const selectedCount = items.filter((i) => i.selected).length;
  const selectedSum = items.filter((i) => i.selected).reduce((acc, i) => acc + i.amount, 0);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <Image source={MascotImages.cards} style={styles.headerMascot} />
            <View>
              <Text style={styles.headerTitle}>Ekstre OCR & Tarayıcı</Text>
              <Text style={styles.headerSub}>Tarih aralığına göre harcama ve faiz ayrıştırıcı</Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.bankPill, { flex: 1, justifyContent: 'center' }]}
                onPress={handleUploadFile}
              >
                <Ionicons name="document-attach-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText}>Dosya Yükle (.pdf/.txt/.csv)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bankPill, { justifyContent: 'center' }]}
                onPress={() => setShowRawInput((v) => !v)}
              >
                <Ionicons name="create-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText}>{showRawInput ? 'Metni Gizle' : 'Metin Yapıştır'}</Text>
              </TouchableOpacity>
            </View>

            {showRawInput && (
              <View style={{ marginTop: 10, gap: 8 }}>
                <TextInput
                  style={{
                    backgroundColor: Colors.cardMuted,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    borderRadius: 10,
                    padding: 10,
                    fontSize: 11.5,
                    color: Colors.textPrimary,
                    minHeight: 110,
                    textAlignVertical: 'top',
                  }}
                  multiline
                  value={statementText}
                  onChangeText={setStatementText}
                  placeholder="Banka ekstrenizden kopyaladığınız satırları buraya yapıştırın..."
                  placeholderTextColor={Colors.textMuted}
                />
                <TouchableOpacity
                  style={{
                    backgroundColor: Colors.textPrimary,
                    paddingVertical: 9,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                  onPress={handleApplyFilter}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                    Metni Ayrıştır & Tarihe Göre Süz
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Bank Quick Templates */}
          <View style={[styles.sectionBox, Shadows.soft]}>
            <Text style={styles.sectionTitle}>1. Banka & Ekstre Şablonu</Text>
            <Text style={styles.sectionSub}>Türkiye banka formatlarından birini seçin:</Text>

            <View style={styles.bankPillsRow}>
              {(
                [
                  { key: 'garanti', label: 'Garanti Bonus' },
                  { key: 'akbank', label: 'Akbank Axess' },
                  { key: 'yapikredi', label: 'Yapı Kredi' },
                  { key: 'enpara', label: 'Enpara.com' },
                  { key: 'isbank', label: 'İş Bankası' },
                ] as { key: BankType; label: string }[]
              ).map((bank) => (
                <TouchableOpacity
                  key={bank.key}
                  style={[
                    styles.bankPill,
                    selectedBankKey === bank.key && styles.bankPillActive,
                  ]}
                  onPress={() => handleSelectSampleBank(bank.key)}
                >
                  <BankVectorIcon bank={bank.key} size={14} />
                  <Text
                    style={[
                      styles.bankPillText,
                      selectedBankKey === bank.key && styles.bankPillTextActive,
                    ]}
                  >
                    {bank.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.bankPill, { flex: 1, justifyContent: 'center' }]}
                onPress={handleUploadFile}
              >
                <Ionicons name="document-attach-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText}>Dosya Yükle (.pdf/.txt/.csv)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bankPill, { justifyContent: 'center' }]}
                onPress={() => setShowRawInput((v) => !v)}
              >
                <Ionicons name="create-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText}>{showRawInput ? 'Metni Gizle' : 'Metin Yapıştır'}</Text>
              </TouchableOpacity>
            </View>

            {showRawInput && (
              <View style={{ marginTop: 10, gap: 8 }}>
                <TextInput
                  style={{
                    backgroundColor: Colors.cardMuted,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    borderRadius: 10,
                    padding: 10,
                    fontSize: 11.5,
                    color: Colors.textPrimary,
                    minHeight: 110,
                    textAlignVertical: 'top',
                  }}
                  multiline
                  value={statementText}
                  onChangeText={setStatementText}
                  placeholder="Banka ekstrenizden kopyaladığınız satırları buraya yapıştırın..."
                  placeholderTextColor={Colors.textMuted}
                />
                <TouchableOpacity
                  style={{
                    backgroundColor: Colors.textPrimary,
                    paddingVertical: 9,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                  onPress={handleApplyFilter}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                    Metni Ayrıştır & Tarihe Göre Süz
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Date Range Selector */}
          <View style={[styles.sectionBox, Shadows.soft]}>
            <View style={styles.dateRangeHeader}>
              <View>
                <Text style={styles.sectionTitle}>2. Ekstre Tarih Aralığı</Text>
                <Text style={styles.sectionSub}>Seçilen dönemdeki işlemler süzülür</Text>
              </View>
              <View style={styles.dateBadge}>
                <Ionicons name="calendar-outline" size={12} color={Colors.textSecondary} />
                <Text style={styles.dateBadgeText}>Kesim: {parseResult.statementDate}</Text>
              </View>
            </View>

            <View style={styles.datesInputRow}>
              <View style={styles.dateInputCol}>
                <Text style={styles.inputLabel}>Başlangıç</Text>
                <TextInput
                  style={styles.dateTextInput}
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-AA-GG"
                />
              </View>

              <View style={styles.dateArrowCol}>
                <Ionicons name="arrow-forward" size={14} color={Colors.textMuted} />
              </View>

              <View style={styles.dateInputCol}>
                <Text style={styles.inputLabel}>Bitiş</Text>
                <TextInput
                  style={styles.dateTextInput}
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-AA-GG"
                />
              </View>

              <TouchableOpacity style={styles.filterBtn} onPress={handleApplyFilter}>
                <Ionicons name="options-outline" size={14} color="#FFFFFF" />
                <Text style={styles.filterBtnText}>Uygula</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.bankPill, { flex: 1, justifyContent: 'center' }]}
                onPress={handleUploadFile}
              >
                <Ionicons name="document-attach-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText}>Dosya Yükle (.pdf/.txt/.csv)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bankPill, { justifyContent: 'center' }]}
                onPress={() => setShowRawInput((v) => !v)}
              >
                <Ionicons name="create-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText}>{showRawInput ? 'Metni Gizle' : 'Metin Yapıştır'}</Text>
              </TouchableOpacity>
            </View>

            {showRawInput && (
              <View style={{ marginTop: 10, gap: 8 }}>
                <TextInput
                  style={{
                    backgroundColor: Colors.cardMuted,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    borderRadius: 10,
                    padding: 10,
                    fontSize: 11.5,
                    color: Colors.textPrimary,
                    minHeight: 110,
                    textAlignVertical: 'top',
                  }}
                  multiline
                  value={statementText}
                  onChangeText={setStatementText}
                  placeholder="Banka ekstrenizden kopyaladığınız satırları buraya yapıştırın..."
                  placeholderTextColor={Colors.textMuted}
                />
                <TouchableOpacity
                  style={{
                    backgroundColor: Colors.textPrimary,
                    paddingVertical: 9,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                  onPress={handleApplyFilter}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                    Metni Ayrıştır & Tarihe Göre Süz
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Statement Overview Card */}
          <View style={styles.overviewBox}>
            <View style={styles.overviewRow}>
              <View>
                <Text style={styles.overviewBank}>{parseResult.bankName}</Text>
                <Text style={styles.overviewCard}>Kart No: •••• {parseResult.cardLast4}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.overviewDebtLabel}>Dönem Borcu</Text>
                <Text style={styles.overviewDebtValue}>{formatCurrency(parseResult.totalDebt)}</Text>
              </View>
            </View>

            {parseResult.totalInterestAndFees > 0 && (
              <View style={styles.interestDetectedBadge}>
                <Ionicons name="alert-circle-outline" size={14} color={Colors.interest} />
                <Text style={styles.interestDetectedText}>
                  Tespit Edilen Faiz & Vergi: {formatCurrency(parseResult.totalInterestAndFees)}
                </Text>
              </View>
            )}
          </View>

          {/* Extracted Transactions List */}
          <View style={[styles.sectionBox, Shadows.soft]}>
            <View style={styles.listHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>3. Ayrıştırılan Kalemler</Text>
                <Text style={styles.sectionSub}>Aktarılacak işlemleri ve paylaşımı seçin</Text>
              </View>
              <View style={styles.toggleAllRow}>
                <TouchableOpacity onPress={() => handleToggleAll(true)}>
                  <Text style={styles.toggleAllText}>Tümü</Text>
                </TouchableOpacity>
                <Text style={styles.dot}>•</Text>
                <TouchableOpacity onPress={() => handleToggleAll(false)}>
                  <Text style={styles.toggleAllText}>Temizle</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.itemsListContainer}>
              {items.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.itemRow,
                    item.selected && styles.itemRowSelected,
                    item.type === 'interest_fee' && styles.itemRowInterest,
                  ]}
                >
                  <TouchableOpacity
                    style={styles.checkboxTouch}
                    onPress={() => handleToggleItem(item.id)}
                  >
                    <Ionicons
                      name={item.selected ? 'checkbox' : 'square-outline'}
                      size={19}
                      color={
                        item.selected
                          ? item.type === 'interest_fee'
                            ? Colors.interest
                            : Colors.textPrimary
                          : Colors.textMuted
                      }
                    />
                  </TouchableOpacity>

                  <View style={styles.itemInfoCol}>
                    <View style={styles.itemTitleRow}>
                      <Text style={styles.itemDesc} numberOfLines={1}>
                        {item.description}
                      </Text>
                      {item.type === 'interest_fee' && (
                        <View style={styles.faizTag}>
                          <Text style={styles.faizTagText}>FAİZ</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.itemDate}>{item.date}</Text>

                    {/* Owner assignment switcher */}
                    <View style={styles.assignmentRow}>
                      {(['joint', 'dudu', 'bubu'] as const).map((who) => (
                        <TouchableOpacity
                          key={who}
                          style={[
                            styles.whoBtn,
                            item.assignedTo === who && styles.whoBtnActive,
                          ]}
                          onPress={() => handleChangeAssignment(item.id, who)}
                        >
                          <PartnerVectorIcon partner={who} size={11} />
                          <Text
                            style={[
                              styles.whoBtnText,
                              item.assignedTo === who && styles.whoBtnTextActive,
                            ]}
                          >
                            {who === 'joint' ? 'Ortak' : who === 'dudu' ? 'Berkay' : 'Sultan'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.itemAmount,
                      item.type === 'interest_fee' && { color: Colors.interest },
                    ]}
                  >
                    {formatCurrency(item.amount)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.bankPill, { flex: 1, justifyContent: 'center' }]}
                onPress={handleUploadFile}
              >
                <Ionicons name="document-attach-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText}>Dosya Yükle (.pdf/.txt/.csv)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bankPill, { justifyContent: 'center' }]}
                onPress={() => setShowRawInput((v) => !v)}
              >
                <Ionicons name="create-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText}>{showRawInput ? 'Metni Gizle' : 'Metin Yapıştır'}</Text>
              </TouchableOpacity>
            </View>

            {showRawInput && (
              <View style={{ marginTop: 10, gap: 8 }}>
                <TextInput
                  style={{
                    backgroundColor: Colors.cardMuted,
                    borderWidth: 1,
                    borderColor: Colors.border,
                    borderRadius: 10,
                    padding: 10,
                    fontSize: 11.5,
                    color: Colors.textPrimary,
                    minHeight: 110,
                    textAlignVertical: 'top',
                  }}
                  multiline
                  value={statementText}
                  onChangeText={setStatementText}
                  placeholder="Banka ekstrenizden kopyaladığınız satırları buraya yapıştırın..."
                  placeholderTextColor={Colors.textMuted}
                />
                <TouchableOpacity
                  style={{
                    backgroundColor: Colors.textPrimary,
                    paddingVertical: 9,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                  onPress={handleApplyFilter}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>
                    Metni Ayrıştır & Tarihe Göre Süz
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom Import Confirmation Bar */}
        <View style={[styles.bottomBar, Shadows.floating]}>
          <View>
            <Text style={styles.bottomBarCount}>{selectedCount} işlem seçildi</Text>
            <Text style={styles.bottomBarSum}>Toplam: {formatCurrency(selectedSum)}</Text>
          </View>

          <TouchableOpacity
            style={styles.confirmImportBtn}
            onPress={handleConfirmImport}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            <Text style={styles.confirmImportBtnText}>Bütçeye Aktar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerMascot: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerSub: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.cardSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 20,
    gap: 14,
    paddingBottom: 110,
  },
  sectionBox: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionSub: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 2,
    marginBottom: 10,
  },
  bankPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bankPillActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  bankPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  bankPillTextActive: {
    color: '#FFFFFF',
  },
  dateRangeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  dateBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  datesInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 8,
    width: '100%',
  },
  dateInputCol: {
    flex: 1,
    minWidth: 100,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    marginBottom: 4,
  },
  dateTextInput: {
    width: '100%',
    minWidth: 0,
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  dateArrowCol: {
    paddingTop: 16,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 16,
    gap: 4,
  },
  filterBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  overviewBox: {
    backgroundColor: Colors.cardSubtle,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overviewBank: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  overviewCard: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  overviewDebtLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  overviewDebtValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 1,
  },
  interestDetectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 10,
    gap: 6,
  },
  interestDetectedText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.interest,
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toggleAllText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dot: {
    color: Colors.textMuted,
  },
  itemsListContainer: {
    marginTop: 10,
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 12,
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  itemRowSelected: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
  },
  itemRowInterest: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  checkboxTouch: {
    paddingRight: 10,
  },
  itemInfoCol: {
    flex: 1,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemDesc: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textPrimary,
    flex: 1,
  },
  faizTag: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
  },
  faizTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.interest,
  },
  itemDate: {
    fontSize: 10.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  assignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 5,
  },
  whoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.cardSubtle,
  },
  whoBtnActive: {
    backgroundColor: Colors.textPrimary,
  },
  whoBtnText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  whoBtnTextActive: {
    color: '#FFFFFF',
  },
  itemAmount: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginLeft: 10,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.card,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomBarCount: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  bottomBarSum: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 1,
  },
  confirmImportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    gap: 6,
  },
  confirmImportBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
  },
});
