import React, { useState, useEffect } from 'react';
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
import {
  CardItem,
  ExpenseCategory,
  ParsedStatementItem,
  PartnerId,
  StatementParseResult,
  Transaction,
} from '../types';
import {
  categorizeDescription,
  CustomCategoryRule,
  getCustomCategoryRules,
  parseRawStatementText,
  saveCustomCategoryRules,
} from '../services/ocrService';
import { CATEGORY_META, formatCurrency } from '../services/budgetService';
import { extractTextFromImageFile, extractTextFromPdfBuffer } from '../services/pdfExtractor';
import { apiService } from '../services/apiService';
import { MascotImages } from './DuduBubuMascots';
import { PartnerVectorIcon } from './CustomIcons';

interface Props {
  visible: boolean;
  cards: CardItem[];
  preselectedCard?: CardItem | null;
  currentUserPartnerId?: PartnerId;
  onClose: () => void;
  onImportTransactions: (
    transactions: Transaction[],
    statementCardSync?: { cardId: string; totalDebt: number }
  ) => Promise<void> | void;
}

const OCR_CATEGORIES: { key: ExpenseCategory; label: string }[] = [
  { key: 'market', label: 'Market' },
  { key: 'dining', label: 'Yeme-İçme' },
  { key: 'shopping', label: 'Alışveriş' },
  { key: 'bills', label: 'Faturalar' },
  { key: 'home_rent', label: 'Kira & Ev' },
  { key: 'transport', label: 'Ulaşım' },
  { key: 'health', label: 'Sağlık' },
  { key: 'entertainment', label: 'Eğlence' },
  { key: 'travel', label: 'Seyahat' },
  { key: 'interest_fee', label: 'Faiz/Masraf' },
  { key: 'other', label: 'Diğer' },
];

export const OCRScannerModal: React.FC<Props> = ({
  visible,
  cards,
  preselectedCard,
  currentUserPartnerId = 'dudu',
  onClose,
  onImportTransactions,
}) => {
  const [statementText, setStatementText] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [parseResult, setParseResult] = useState<StatementParseResult | null>(null);
  const [items, setItems] = useState<ParsedStatementItem[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string>(preselectedCard?.id || cards[0]?.id || '');
  const [showRawInput, setShowRawInput] = useState<boolean>(false);
  const [isParsingPdf, setIsParsingPdf] = useState<boolean>(false);
  const [parseStatusText, setParseStatusText] = useState<string>('');
  const [uploadedPages, setUploadedPages] = useState<{ id: string; name: string; text: string; file?: File }[]>([]);
  const [fileFeedback, setFileFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [syncCardDebt, setSyncCardDebt] = useState<boolean>(true);

  // Category & custom keyword rules state
  const [editingItemCategoryId, setEditingItemCategoryId] = useState<string | null>(null);
  const [showRulesBox, setShowRulesBox] = useState<boolean>(false);
  const [customRules, setCustomRules] = useState<CustomCategoryRule[]>([]);
  const [newRuleKeyword, setNewRuleKeyword] = useState<string>('');
  const [newRuleCategory, setNewRuleCategory] = useState<ExpenseCategory>('market');

  useEffect(() => {
    if (visible) {
      setCustomRules(getCustomCategoryRules());
      setSelectedCardId(preselectedCard?.id || cards[0]?.id || '');
    }
  }, [visible, preselectedCard, cards]);

  const applyRulesToItems = (list: ParsedStatementItem[], rules: CustomCategoryRule[]): ParsedStatementItem[] => {
    return list.map((item) => {
      const { category, isInterest } = categorizeDescription(item.description, rules);
      const nextType: ParsedStatementItem['type'] = isInterest
        ? 'interest_fee'
        : item.type === 'payment'
        ? 'payment'
        : 'expense';
      return {
        ...item,
        category,
        type: nextType,
      };
    });
  };

  const handleApplyFilter = () => {
    const res = parseRawStatementText(statementText, { startDate, endDate }, customRules, currentUserPartnerId);
    setParseResult(res);
    setItems(res.items.map((i) => ({ ...i, selected: true, assignedTo: currentUserPartnerId })));
  };

  const handleParseTextAutoRange = (text: string, sourceLabel?: string) => {
    // Parse WITHOUT date filter first so real PDF transactions from any month are never hidden
    const res = parseRawStatementText(text, undefined, customRules, currentUserPartnerId);
    setParseResult(res);
    setStartDate(res.startDate);
    setEndDate(res.endDate);
    setItems(res.items.map((i) => ({ ...i, selected: true, assignedTo: currentUserPartnerId })));
    // Auto-select matching card by last 4 digits when found
    if (res.cardLast4 && res.cardLast4 !== '----') {
      const matched = cards.find((c) => c.cardNumberLast4 === res.cardLast4);
      if (matched) setSelectedCardId(matched.id);
    }
    if (res.items.length === 0) {
      setShowRawInput(true);
      setFileFeedback({
        type: 'error',
        text: `${sourceLabel || 'Metin'} okundu ancak tarih + tutar içeren satır eşleşmedi. Metni aşağıdan kontrol edebilirsiniz.`,
      });
    } else if (sourceLabel) {
      setFileFeedback({
        type: 'success',
        text: `${sourceLabel} içerisinden ${res.items.length} işlem ayrıştırıldı (${res.startDate} – ${res.endDate}).`,
      });
    }
  };

  const handleUploadFile = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      setShowRawInput(true);
      setFileFeedback({
        type: 'error',
        text: 'Ekstre metnini aşağıdaki alana yapıştırıp Ayrıştır butonuna basabilirsiniz.',
      });
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.pdf,.txt,.csv,image/*,.png,.jpg,.jpeg,.webp,.heic';
    input.onchange = async (e: any) => {
      const files: File[] = Array.from(e.target?.files || []);
      if (files.length === 0) return;

      // Keep natural order (e.g. page 1, 2, 3) when filenames contain numbers
      files.sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true }));

      setFileFeedback(null);
      setIsParsingPdf(true);

      // 1. Try Gemini Vision API on backend first for near-100% accuracy across all banks (images & PDFs)
      const visionEligible = files.every((f) => {
        const lower = String(f.name || '').toLowerCase();
        const type = String(f.type || '');
        return (
          lower.endsWith('.pdf') ||
          type.startsWith('image/') ||
          /\.(png|jpe?g|webp|heic|bmp|gif)$/.test(lower)
        );
      });

      if (visionEligible && typeof FileReader !== 'undefined') {
        try {
          setParseStatusText(`AI Vision ile ${files.length} sayfa okunuyor...`);
          const encoded = await Promise.all(
            files.map(
              (f) =>
                new Promise<{ mimeType: string; dataBase64: string; name: string }>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => {
                    const dataUrl = String(reader.result || '');
                    const commaIdx = dataUrl.indexOf(',');
                    const dataBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
                    const lower = String(f.name || '').toLowerCase();
                    const mimeType =
                      f.type ||
                      (lower.endsWith('.pdf')
                        ? 'application/pdf'
                        : lower.endsWith('.png')
                        ? 'image/png'
                        : 'image/jpeg');
                    resolve({ mimeType, dataBase64, name: f.name });
                  };
                  reader.onerror = () => reject(new Error('Dosya okunamadı'));
                  reader.readAsDataURL(f);
                })
            )
          );

          const aiRes = await apiService.parseStatementWithVision(encoded);
          const aiItems: ParsedStatementItem[] = (aiRes.items || []).map((i: any) => ({
            ...i,
            selected: true,
            assignedTo: currentUserPartnerId,
          }));
          setParseResult({
            bankName: aiRes.bankName,
            bank: aiRes.bank,
            cardLast4: aiRes.cardLast4,
            statementDate: aiRes.statementDate,
            startDate: aiRes.startDate,
            endDate: aiRes.endDate,
            totalDebt: aiRes.totalDebt,
            minimumDue: aiRes.minimumDue,
            totalInterestAndFees: aiRes.totalInterestAndFees,
            items: aiItems,
          });
          setStartDate(aiRes.startDate);
          setEndDate(aiRes.endDate);
          setItems(aiItems);
          if (aiRes.cardLast4 && aiRes.cardLast4 !== '----') {
            const matched = cards.find((c) => c.cardNumberLast4 === aiRes.cardLast4);
            if (matched) setSelectedCardId(matched.id);
          }
          setUploadedPages(
            files.map((f, idx) => ({
              id: `ai-pg-${Date.now()}-${idx}`,
              name: f.name,
              text: '',
              file: f,
            }))
          );
          setFileFeedback({
            type: 'success',
            text: `AI Vision ile ${aiItems.length} işlem ayrıştırıldı (${aiRes.bankName} · ${aiRes.startDate} – ${aiRes.endDate}).`,
          });
          setIsParsingPdf(false);
          setParseStatusText('');
          return;
        } catch (err: any) {
          const reason = err?.message || 'Bilinmeyen hata';
          console.warn('[Vision OCR fallback to local]:', reason);
          setFileFeedback({
            type: 'error',
            text: `AI Vision kullanılamadı (${reason}) — yerel OCR deneniyor.`,
          });
        }
      }

      const newlyExtracted: { id: string; name: string; text: string }[] = [];
      const failedNames: string[] = [];

      try {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const prefix = files.length > 1 ? `(${i + 1}/${files.length}) ` : '';
          const lowerName = String(file.name || '').toLowerCase();
          const isImage =
            String(file.type || '').startsWith('image/') ||
            /\.(png|jpe?g|webp|heic|bmp|gif)$/.test(lowerName);

          try {
            let text = '';
            if (lowerName.endsWith('.pdf')) {
              setParseStatusText(`${prefix}PDF okunuyor...`);
              const buffer = await file.arrayBuffer();
              text = await extractTextFromPdfBuffer(buffer);
            } else if (isImage) {
              setParseStatusText(`${prefix}Görsel OCR başlatılıyor...`);
              text = await extractTextFromImageFile(file, (msg) =>
                setParseStatusText(`${prefix}${msg}`)
              );
            } else {
              setParseStatusText(`${prefix}Dosya okunuyor...`);
              const buffer = await file.arrayBuffer();
              text = new TextDecoder('utf-8').decode(buffer);
            }
            if (text.trim()) {
              newlyExtracted.push({
                id: `pg-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
                name: file.name,
                text: text.trim(),
              });
            } else {
              failedNames.push(file.name);
            }
          } catch (err) {
            console.error(`File/OCR extract error for ${file.name}:`, err);
            failedNames.push(file.name);
          }
        }

        // Append newly uploaded pages to existing ones so users can add pages 1-by-1 OR all at once
        const allPages = [...uploadedPages, ...newlyExtracted];
        setUploadedPages(allPages);

        const combinedText = allPages.map((p) => p.text).join('\n\n');
        setStatementText(combinedText);
        setShowRawInput(true);

        if (!combinedText) {
          setFileFeedback({
            type: 'error',
            text: 'Seçilen dosya/resimlerden metin okunamadı. Daha net görseller deneyebilir veya metni yapıştırabilirsiniz.',
          });
          return;
        }

        const label =
          allPages.length === 1 ? allPages[0].name : `${allPages.length} sayfa birleştirildi`;
        handleParseTextAutoRange(combinedText, label);
        if (failedNames.length > 0) {
          setFileFeedback({
            type: 'error',
            text: `Kısmi okuma: ${failedNames.join(', ')} okunamadı; ${newlyExtracted.length} yeni sayfa eklendi.`,
          });
        }
      } finally {
        setIsParsingPdf(false);
        setParseStatusText('');
      }
    };
    input.click();
  };

  const handleRemoveUploadedPage = (pageId: string) => {
    const nextPages = uploadedPages.filter((p) => p.id !== pageId);
    setUploadedPages(nextPages);
    const combinedText = nextPages.map((p) => p.text).join('\n\n');
    setStatementText(combinedText);
    if (!combinedText) {
      setParseResult(null);
      setItems([]);
      setFileFeedback(null);
    } else {
      handleParseTextAutoRange(
        combinedText,
        nextPages.length === 1 ? nextPages[0].name : `${nextPages.length} sayfa`
      );
    }
  };

  const handleAddRule = () => {
    const keyword = newRuleKeyword.trim();
    if (!keyword) return;
    const rule: CustomCategoryRule = {
      id: `rule-${Date.now()}`,
      keyword,
      category: newRuleCategory,
    };
    const updated = [rule, ...customRules];
    setCustomRules(updated);
    saveCustomCategoryRules(updated);
    setItems((prev) => applyRulesToItems(prev, updated));
    setNewRuleKeyword('');
  };

  const handleDeleteRule = (id: string) => {
    const updated = customRules.filter((r) => r.id !== id);
    setCustomRules(updated);
    saveCustomCategoryRules(updated);
    setItems((prev) => applyRulesToItems(prev, updated));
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

  const handleAssignAllSelected = (assignedTo: PartnerId | 'joint') => {
    setItems((prev) =>
      prev.map((i) => (i.selected ? { ...i, assignedTo } : i))
    );
  };

  const handleChangeItemCategory = (id: string, category: ExpenseCategory) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              category,
              type: category === 'interest_fee' ? 'interest_fee' : 'expense',
            }
          : i
      )
    );
    setEditingItemCategoryId(null);
  };

  const handleConfirmImport = async () => {
    const selectedItems = items.filter((i) => i.selected);
    if (selectedItems.length === 0) {
      Alert.alert('Uyarı', 'Lütfen bütçeye eklemek için en az bir işlem seçin.');
      return;
    }

    const newTransactions: Transaction[] = selectedItems.map((item) => {
      const isInterest = item.type === 'interest_fee' || item.category === 'interest_fee';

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
        id: `imported-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: item.description,
        amount: item.amount,
        type: isInterest ? 'interest_fee' : 'expense',
        category: item.category,
        categoryLabel: CATEGORY_META[item.category]?.label || item.category,
        paidBy: item.assignedTo,
        split: {
          type: splitType,
          duduAmount,
          bubuAmount,
        },
        cardId: selectedCardId || undefined,
        date: item.date,
        isInterestOrFee: isInterest,
        note: `Ekstre (${parseResult?.bankName || 'Banka'})`,
      };
    });

    setIsImporting(true);
    try {
      const statementCardSync =
        syncCardDebt && selectedCardId && parseResult && parseResult.totalDebt > 0
          ? { cardId: selectedCardId, totalDebt: parseResult.totalDebt }
          : undefined;
      await onImportTransactions(newTransactions, statementCardSync);
      onClose();
    } catch (err: any) {
      const msg = err?.message || 'Ekstre işlemleri veritabanına aktarılamadı.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(msg);
      } else {
        Alert.alert('Aktarım Hatası', msg);
      }
    } finally {
      setIsImporting(false);
    }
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
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>Ekstre OCR & Tarayıcı</Text>
              <Text style={styles.headerSub} numberOfLines={1}>Otomatik & özel kategori eşleştirme</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* 1. File Upload / Paste */}
          <View style={[styles.sectionBox, Shadows.soft]}>
            <Text style={styles.sectionTitle}>1. Ekstre Dosyası Yükle veya Metin Yapıştır</Text>
            <Text style={styles.sectionSub}>Tek veya birden fazla PDF, resim (JPG/PNG), TXT ya da CSV seçebilirsiniz:</Text>

            {/* Card Picker */}
            {cards.length > 0 && (
              <View style={{ marginBottom: 10 }}>
                <Text style={[styles.inputLabel, { marginBottom: 6 }]}>Hangi Karta Ait?</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  <TouchableOpacity
                    style={[
                      styles.bankPill,
                      selectedCardId === '' && styles.bankPillActive,
                    ]}
                    onPress={() => setSelectedCardId('')}
                  >
                    <Ionicons
                      name="remove-circle-outline"
                      size={13}
                      color={selectedCardId === '' ? '#FFFFFF' : Colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.bankPillText,
                        selectedCardId === '' && styles.bankPillTextActive,
                      ]}
                    >
                      Kart Seçme
                    </Text>
                  </TouchableOpacity>
                  {cards.map((card) => {
                    const isSelected = selectedCardId === card.id;
                    return (
                      <TouchableOpacity
                        key={card.id}
                        style={[
                          styles.bankPill,
                          isSelected && styles.bankPillActive,
                        ]}
                        onPress={() => setSelectedCardId(card.id)}
                      >
                        <Ionicons
                          name="card-outline"
                          size={13}
                          color={isSelected ? '#FFFFFF' : Colors.textPrimary}
                        />
                        <Text
                          style={[
                            styles.bankPillText,
                            isSelected && styles.bankPillTextActive,
                          ]}
                        >
                          {card.bankName.split(' ')[0]} · •••• {card.cardNumberLast4}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <View style={styles.uploadRow}>
              <TouchableOpacity
                style={[styles.bankPill, { flex: 1, justifyContent: 'center', opacity: isParsingPdf ? 0.6 : 1 }]}
                onPress={handleUploadFile}
                disabled={isParsingPdf}
              >
                <Ionicons name="document-attach-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText} numberOfLines={1}>
                  {isParsingPdf
                    ? parseStatusText || 'Okunuyor...'
                    : uploadedPages.length > 0
                    ? `Sayfa Ekle (${uploadedPages.length})`
                    : 'Dosya / Resim (Çoklu)'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bankPill, { flex: 1, justifyContent: 'center' }]}
                onPress={() => setShowRawInput((v) => !v)}
              >
                <Ionicons name="create-outline" size={14} color={Colors.textPrimary} />
                <Text style={styles.bankPillText} numberOfLines={1}>
                  {showRawInput ? 'Metni Gizle' : 'Metin Yapıştır'}
                </Text>
              </TouchableOpacity>
            </View>

            {uploadedPages.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, alignItems: 'center' }}>
                {uploadedPages.map((pg, idx) => (
                  <View
                    key={pg.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: Colors.cardSubtle,
                      borderWidth: 1,
                      borderColor: Colors.border,
                      borderRadius: 8,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      maxWidth: '100%',
                    }}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '600', color: Colors.textPrimary }} numberOfLines={1}>
                      {idx + 1}. {pg.name}
                    </Text>
                    <TouchableOpacity onPress={() => handleRemoveUploadedPage(pg.id)}>
                      <Ionicons name="close-circle" size={14} color={Colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity
                  onPress={() => {
                    setUploadedPages([]);
                    setStatementText('');
                    setParseResult(null);
                    setItems([]);
                    setFileFeedback(null);
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '600', color: Colors.expense, paddingHorizontal: 4 }}>
                    Temizle
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {fileFeedback && (
              <View
                style={{
                  marginTop: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  borderRadius: 8,
                  backgroundColor: fileFeedback.type === 'success' ? '#ECFDF5' : '#FEF2F2',
                  borderWidth: 1,
                  borderColor: fileFeedback.type === 'success' ? '#A7F3D0' : '#FECACA',
                }}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '600',
                    color: fileFeedback.type === 'success' ? Colors.income : Colors.expense,
                  }}
                >
                  {fileFeedback.text}
                </Text>
              </View>
            )}

            {showRawInput && (
              <View style={styles.rawInputBox}>
                <TextInput
                  style={styles.rawTextInput}
                  multiline
                  value={statementText}
                  onChangeText={setStatementText}
                  placeholder="Banka ekstrenizden kopyaladığınız satırları buraya yapıştırın..."
                  placeholderTextColor={Colors.textMuted}
                />
                <TouchableOpacity
                  style={styles.applyRawBtn}
                  onPress={() => handleParseTextAutoRange(statementText)}
                >
                  <Text style={styles.applyRawBtnText}>Metni Ayrıştır (Tüm Tarihler)</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Empty state before any real statement is uploaded */}
          {!parseResult && (
            <View style={[styles.sectionBox, Shadows.soft, { alignItems: 'center', paddingVertical: 28, gap: 6 }]}>
              <Ionicons name="document-text-outline" size={32} color={Colors.textMuted} />
              <Text style={[styles.sectionTitle, { textAlign: 'center' }]}>Henüz ekstre yüklenmedi</Text>
              <Text style={[styles.sectionSub, { textAlign: 'center', marginBottom: 0 }]}>
                Yukarıdan PDF/TXT/CSV dosyanızı seçin veya ekstre metnini yapıştırın.
              </Text>
            </View>
          )}

          {/* 2. Date Range Selector */}
          {parseResult && (
          <View style={[styles.sectionBox, Shadows.soft]}>
            <View style={styles.dateRangeHeader}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.sectionTitle}>2. Ekstre Tarih Aralığı</Text>
                <Text style={styles.sectionSub}>Seçilen dönemdeki işlemler süzülür</Text>
              </View>
              <View style={styles.dateBadge}>
                <Ionicons name="calendar-outline" size={12} color={Colors.textSecondary} />
                <Text style={styles.dateBadgeText}>{parseResult.statementDate}</Text>
              </View>
            </View>

            <View style={[styles.datesInputRow, { flexWrap: 'wrap' }]}>
              <View style={[styles.dateInputCol, { minWidth: 120 }]}>
                <Text style={styles.inputLabel}>Başlangıç</Text>
                <TextInput
                  style={styles.dateTextInput}
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-AA-GG"
                />
              </View>

              <View style={[styles.dateInputCol, { minWidth: 120 }]}>
                <Text style={styles.inputLabel}>Bitiş</Text>
                <TextInput
                  style={styles.dateTextInput}
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-AA-GG"
                />
              </View>
            </View>
            <TouchableOpacity style={[styles.filterBtn, { alignSelf: 'stretch', justifyContent: 'center', marginTop: 8 }]} onPress={handleApplyFilter}>
              <Ionicons name="options-outline" size={14} color="#FFFFFF" />
              <Text style={styles.filterBtnText}>Tarih Filtresini Uygula</Text>
            </TouchableOpacity>
          </View>
          )}

          {/* Statement Overview */}
          {parseResult && (
          <View style={styles.overviewBox}>
            <View style={styles.overviewRow}>
              <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
                <Text style={styles.overviewBank} numberOfLines={1}>{parseResult.bankName}</Text>
                <Text style={styles.overviewCard}>Kart No: •••• {parseResult.cardLast4}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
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

            {Boolean(selectedCardId) && parseResult.totalDebt > 0 && (
              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 10,
                  paddingTop: 10,
                  borderTopWidth: 1,
                  borderTopColor: Colors.border,
                }}
                onPress={() => setSyncCardDebt((v) => !v)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={syncCardDebt ? 'checkbox' : 'square-outline'}
                  size={18}
                  color={syncCardDebt ? Colors.textPrimary : Colors.textMuted}
                />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: Colors.textPrimary }}>
                  Kartın güncel borcunu dönem borcuna eşitle ({formatCurrency(parseResult.totalDebt)})
                </Text>
              </TouchableOpacity>
            )}
          </View>
          )}

          {/* 3. Extracted Transactions + Category Rules */}
          {parseResult && (
          <View style={[styles.sectionBox, Shadows.soft]}>
            <View style={styles.listHeaderRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.sectionTitle}>3. Ayrıştırılan Kalemler</Text>
                <Text style={styles.sectionSub}>Kategoriye dokunarak değiştirebilirsiniz</Text>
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

            {/* Custom Keyword Rules Toggle & Editor */}
            <TouchableOpacity
              style={styles.rulesToggleBtn}
              onPress={() => setShowRulesBox((v) => !v)}
            >
              <Ionicons name="pricetag-outline" size={14} color={Colors.textPrimary} />
              <Text style={styles.rulesToggleText}>
                Özel Kategori Kuralları ({customRules.length})
              </Text>
              <Ionicons
                name={showRulesBox ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={Colors.textSecondary}
              />
            </TouchableOpacity>

            {showRulesBox && (
              <View style={styles.rulesBox}>
                <Text style={styles.rulesHint}>
                  Örn. "köfteci yusuf" yazıp Yeme-İçme seçin; sonraki tüm ekstrelerde otomatik tanınır.
                </Text>
                <View style={styles.ruleInputRow}>
                  <TextInput
                    style={styles.ruleInput}
                    value={newRuleKeyword}
                    onChangeText={setNewRuleKeyword}
                    placeholder="Kelime (ör. spor salonu)"
                    placeholderTextColor={Colors.textMuted}
                  />
                  <TouchableOpacity style={styles.ruleAddBtn} onPress={handleAddRule}>
                    <Text style={styles.ruleAddBtnText}>Ekle</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ruleCatScroll}>
                  {OCR_CATEGORIES.map((c) => (
                    <TouchableOpacity
                      key={c.key}
                      style={[
                        styles.miniCatChip,
                        newRuleCategory === c.key && styles.miniCatChipActive,
                      ]}
                      onPress={() => setNewRuleCategory(c.key)}
                    >
                      <Text
                        style={[
                          styles.miniCatChipText,
                          newRuleCategory === c.key && styles.miniCatChipTextActive,
                        ]}
                      >
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {customRules.length > 0 && (
                  <View style={styles.savedRulesList}>
                    {customRules.map((r) => (
                      <View key={r.id} style={styles.savedRulePill}>
                        <Text style={styles.savedRuleText}>
                          "{r.keyword}" → {CATEGORY_META[r.category]?.label || r.category}
                        </Text>
                        <TouchableOpacity onPress={() => handleDeleteRule(r.id)}>
                          <Ionicons name="close-circle" size={14} color={Colors.textMuted} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Quick Bulk Owner Assignment */}
            {items.length > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                <Text style={{ fontSize: 11, fontWeight: '600', color: Colors.textSecondary }}>
                  Seçililere ata:
                </Text>
                {(
                  [
                    { key: currentUserPartnerId, label: 'Ben' },
                    { key: 'dudu', label: 'Berkay' },
                    { key: 'bubu', label: 'Sultan' },
                    { key: 'joint', label: 'Ortak' },
                  ] as { key: PartnerId | 'joint'; label: string }[]
                )
                  .filter((opt, idx, arr) => arr.findIndex((x) => x.key === opt.key) === idx)
                  .map((opt) => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.whoBtn,
                        { paddingHorizontal: 9, paddingVertical: 5 },
                      ]}
                      onPress={() => handleAssignAllSelected(opt.key)}
                    >
                      <PartnerVectorIcon partner={opt.key} size={11} />
                      <Text style={{ fontSize: 11, fontWeight: '600', color: Colors.textPrimary }}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </View>
            )}

            {/* Items List */}
            <View style={styles.itemsListContainer}>
              {items.map((item) => {
                const catMeta = CATEGORY_META[item.category] || { label: item.category, color: Colors.textSecondary };
                const isEditingCat = editingItemCategoryId === item.id;

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      item.selected && styles.itemRowSelected,
                      item.type === 'interest_fee' && styles.itemRowInterest,
                    ]}
                  >
                    <View style={styles.itemRow}>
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

                        {/* Owner + Category picker row */}
                        <View style={styles.controlsRow}>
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

                          <TouchableOpacity
                            style={[
                              styles.catPickerTrigger,
                              { borderColor: `${catMeta.color}55`, backgroundColor: `${catMeta.color}12` },
                            ]}
                            onPress={() =>
                              setEditingItemCategoryId(isEditingCat ? null : item.id)
                            }
                          >
                            <Text style={[styles.catPickerTriggerText, { color: catMeta.color }]}>
                              {catMeta.label}
                            </Text>
                            <Ionicons name="chevron-down" size={10} color={catMeta.color} />
                          </TouchableOpacity>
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

                    {/* Inline Category Selector for this row */}
                    {isEditingCat && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.inlineCatScroll}
                      >
                        {OCR_CATEGORIES.map((c) => (
                          <TouchableOpacity
                            key={c.key}
                            style={[
                              styles.miniCatChip,
                              item.category === c.key && styles.miniCatChipActive,
                            ]}
                            onPress={() => handleChangeItemCategory(item.id, c.key)}
                          >
                            <Text
                              style={[
                                styles.miniCatChipText,
                                item.category === c.key && styles.miniCatChipTextActive,
                              ]}
                            >
                              {c.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
          )}
        </ScrollView>

        {/* Bottom Import Bar */}
        <View style={[styles.bottomBar, Shadows.floating]}>
          <View>
            <Text style={styles.bottomBarCount}>{selectedCount} işlem seçildi</Text>
            <Text style={styles.bottomBarSum}>Toplam: {formatCurrency(selectedSum)}</Text>
          </View>

          <TouchableOpacity
            style={[styles.confirmImportBtn, (isImporting || selectedCount === 0) && { opacity: 0.65 }]}
            onPress={handleConfirmImport}
            disabled={isImporting || selectedCount === 0}
            activeOpacity={0.85}
          >
            <Ionicons name={isImporting ? 'hourglass-outline' : 'checkmark'} size={16} color="#FFFFFF" />
            <Text style={styles.confirmImportBtnText}>
              {isImporting ? 'Aktarılıyor...' : 'Bütçeye Aktar'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: Colors.background,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  headerMascot: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 15.5,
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
    flexShrink: 0,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 110,
    width: '100%',
  },
  sectionBox: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    width: '100%',
    overflow: 'hidden',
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
    gap: 6,
  },
  bankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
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
  uploadRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    width: '100%',
  },
  rawInputBox: {
    marginTop: 10,
    gap: 8,
  },
  rawTextInput: {
    width: '100%',
    minWidth: 0,
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 12,
    color: Colors.textPrimary,
    minHeight: 110,
    textAlignVertical: 'top',
  },
  applyRawBtn: {
    backgroundColor: Colors.textPrimary,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  applyRawBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  dateRangeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    flexShrink: 0,
  },
  dateBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  datesInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    marginTop: 6,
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
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 4,
    flexShrink: 0,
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
    width: '100%',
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
    alignItems: 'flex-start',
    gap: 8,
  },
  toggleAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  toggleAllText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dot: {
    color: Colors.textMuted,
  },
  rulesToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
  },
  rulesToggleText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  rulesBox: {
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    gap: 8,
  },
  rulesHint: {
    fontSize: 10.5,
    color: Colors.textMuted,
    lineHeight: 14,
  },
  ruleInputRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  ruleInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    color: Colors.textPrimary,
  },
  ruleAddBtn: {
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 12,
    borderRadius: 8,
    justifyContent: 'center',
    flexShrink: 0,
  },
  ruleAddBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
  ruleCatScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  savedRulesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  savedRulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  savedRuleText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  miniCatChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  miniCatChipActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  miniCatChipText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  miniCatChipTextActive: {
    color: '#FFFFFF',
  },
  itemsListContainer: {
    gap: 8,
  },
  itemCard: {
    borderRadius: 12,
    backgroundColor: Colors.cardMuted,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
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
    paddingRight: 8,
  },
  itemInfoCol: {
    flex: 1,
    minWidth: 0,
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
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 6,
    gap: 4,
  },
  whoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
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
  catPickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  catPickerTriggerText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inlineCatScroll: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    gap: 6,
  },
  itemAmount: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginLeft: 8,
    flexShrink: 0,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.card,
    paddingHorizontal: 16,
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
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 1,
  },
  confirmImportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    gap: 6,
  },
  confirmImportBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
