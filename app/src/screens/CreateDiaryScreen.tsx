import { useEffect, useRef, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, type ThemeColors } from '../constants/theme';
import { useAppTheme } from '../context/ThemeContext';
import { CollectionSelector } from '../components/CollectionSelector';
import { DiaryPhotoPicker } from '../components/DiaryPhotoPicker';
import { useDiaries } from '../context/DiaryContext';
import { deviceMediaLibraryAdapter } from '../data/DeviceMediaLibraryAdapter';
import type { OutingPhotoSelection } from '../data/OutingPhotoSelection';
import { SQLiteOutingPhotoRepository } from '../data/SQLiteOutingPhotoRepository';
import { SQLiteCollectionRepository } from '../data/SQLiteCollectionRepository';
import type { RootStackParamList } from '../navigation/RootNavigator';
import type { DiaryCollection } from '../types/collection';
import { ThemedText as Text } from '../components/ThemedText';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateDiary'>;
const collectionRepository = new SQLiteCollectionRepository();
const outingPhotoRepository = new SQLiteOutingPhotoRepository();

export function CreateDiaryScreen({ navigation, route }: Props) {
  const { colors } = useAppTheme();
  const styles = createStyles(colors);
  const { addDiary, savedPoints } = useDiaries();
  const [collections, setCollections] = useState<DiaryCollection[]>([]);
  const [collectionId, setCollectionId] = useState<string>();
  const [pointId, setPointId] = useState(savedPoints[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [photoUri, setPhotoUri] = useState<string>();
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [coverUri, setCoverUri] = useState<string>();
  const [tags, setTags] = useState('');
  const outing = route.params?.outing;
  const [importedPhotos, setImportedPhotos] = useState<OutingPhotoSelection[]>([]);
  const [importStatus, setImportStatus] = useState<'loading' | 'ready' | 'error'>(outing ? 'loading' : 'ready');
  const [importAttempt, setImportAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!pointId && savedPoints[0]) setPointId(savedPoints[0].id);
  }, [pointId, savedPoints]);

  useEffect(() => {
    void collectionRepository.listCollections().then((nextCollections) => {
      setCollections(nextCollections);
      if (!outing) setCollectionId((current) => current ?? nextCollections[0]?.id);
    }).catch(() => {
      Alert.alert("모음집을 불러오지 못했습니다", "모음집 없이 기록을 작성할 수 있습니다.");
    });
  }, [outing]);

  useEffect(() => {
    if (!outing) return;
    let active = true;
    outingPhotoRepository.listConfirmed(outing.id).then(
      (photos) => {
        if (!active) return;
        setImportedPhotos(photos);
        setPhotoUris(Array.from(new Set(photos.map((photo) => photo.uri))));
        setImportStatus('ready');
      },
      () => {
        if (active) setImportStatus('error');
      },
    );
    return () => { active = false; };
  }, [outing, importAttempt]);

  const save = async () => {
    if (savingRef.current || importStatus !== 'ready') return;
    const selectedUris = outing ? photoUris : photoUri ? [photoUri] : [];
    if (!pointId || !selectedUris.length || !title.trim() || !summary.trim()) {
      Alert.alert('내용을 확인해 주세요', '사진, 장소, 제목, 기록을 모두 입력해 주세요.');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const orderedUris = coverUri && selectedUris.includes(coverUri)
        ? [coverUri, ...selectedUris.filter((uri) => uri !== coverUri)]
        : selectedUris;
      const photoInputs = outing ? await Promise.all(orderedUris.map(async (uri) => {
        const photo = importedPhotos.find((item) => item.uri === uri);
        const resolvedUri = photo?.assetId && (photo.source === 'candidate' || !uri.startsWith('file:'))
          ? await deviceMediaLibraryAdapter.resolveLocalUri(photo.assetId)
          : undefined;
        return {
          fileUri: resolvedUri ?? uri,
          takenAt: photo?.createdTime ? new Date(photo.createdTime).toISOString() : undefined,
        };
      })) : undefined;
      const visitedAt = outing?.startedAt ?? new Date().toISOString();

      await addDiary({
        pointId,
        outingId: outing?.id,
        title: title.trim(),
        summary: summary.trim(),
        photoUri: orderedUris[0],
        photoUris: orderedUris,
        photoInputs,
        tags: outing ? Array.from(new Set(tags.split(',').map((tag) => tag.trim()).filter(Boolean))) : undefined,
        date: visitedAt.slice(0, 10),
        visitedAt,
        collectionId,
      });
      navigation.goBack();
    } catch {
      Alert.alert('저장하지 못했습니다', outing
        ? '사진을 열 수 없다면 해당 사진을 빼거나 다시 추가한 뒤 저장해 주세요.'
        : '사진 파일 또는 로컬 저장소를 확인한 뒤 다시 시도해 주세요.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Pressable accessibilityRole="button" hitSlop={10} disabled={saving} onPress={navigation.goBack}><Text style={styles.cancel}>취소</Text></Pressable>
        <Text style={styles.headerTitle}>{outing ? "외출 일기 작성" : "새 기록"}</Text>
        <Pressable accessibilityRole="button" hitSlop={10} disabled={saving || importStatus !== "ready"} onPress={() => void save()}><Text style={styles.save}>{saving ? "저장 중" : "저장"}</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>저장된 장소</Text>
        <View style={styles.locations}>
          {savedPoints.map((point) => (
            <Pressable
              key={point.id}
              onPress={() => setPointId(point.id)}
              style={[styles.locationChip, point.id === pointId && styles.locationChipSelected]}
            >
              <Text style={[styles.locationText, point.id === pointId && styles.locationTextSelected]}>
                {point.location}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.label}>모음집</Text>
        <CollectionSelector
          allowNone
          collections={collections}
          onSelect={setCollectionId}
          selectedCollectionId={collectionId}
        />
        <Text style={styles.label}>사진</Text>
        {outing ? (
          <>
            {importStatus === 'loading' && <Text>확정 사진 불러오는 중</Text>}
            {importStatus === 'error' && (
              <Pressable accessibilityRole="button" onPress={() => {
                setImportStatus('loading');
                setImportAttempt((attempt) => attempt + 1);
              }}>
                <Text>확정 사진 불러오기 재시도</Text>
              </Pressable>
            )}
            {importStatus === 'ready' && (
              <DiaryPhotoPicker multiple disabled={saving} onChange={setPhotoUri} photoUris={photoUris}
                onChangeMultiple={setPhotoUris} coverPhotoUri={coverUri} onCoverPhotoChange={setCoverUri} />
            )}
          </>
        ) : <DiaryPhotoPicker disabled={saving} onChange={setPhotoUri} photoUri={photoUri} />}
        <Text style={styles.label}>제목</Text>
        <TextInput onChangeText={setTitle} placeholder="오늘의 기억" placeholderTextColor={colors.textMuted} style={styles.input} value={title} />
        <Text style={styles.label}>기록</Text>
        <TextInput multiline onChangeText={setSummary} placeholder="이 장소에서의 기억을 남겨 보세요." placeholderTextColor={colors.textMuted} style={[styles.input, styles.summary]} textAlignVertical="top" value={summary} />
        {outing && (
          <>
            <Text style={styles.label}>태그</Text>
            <TextInput onChangeText={setTags} placeholder="쉼표로 태그 구분" placeholderTextColor={colors.textMuted}
              style={styles.input} value={tags} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: { backgroundColor: colors.background, flex: 1 },
  header: { alignItems: 'center', borderBottomColor: colors.border, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', padding: spacing.md },
  headerTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  cancel: { color: colors.textMuted, fontSize: 15 },
  save: { color: colors.primary, fontSize: 15, fontWeight: '800' },
  content: { padding: spacing.lg },
  label: { color: colors.text, fontSize: 14, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.md },
  locations: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  locationChip: { backgroundColor: colors.surface, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  locationChipSelected: { backgroundColor: colors.primary },
  locationText: { color: colors.text, fontWeight: '600' },
  locationTextSelected: { color: colors.surface },
  input: { backgroundColor: colors.surface, borderRadius: 14, color: colors.text, elevation: 1, fontFamily: colors.fontFamily, fontSize: 16, padding: spacing.md, shadowColor: colors.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6 },
  summary: { minHeight: 150 },
});
