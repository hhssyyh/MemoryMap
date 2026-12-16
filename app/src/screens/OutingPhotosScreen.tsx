import { useCallback, useState } from "react";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ActivityIndicator, Alert, Button, FlatList, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OutingPhotoEditor } from "../components/OutingPhotoEditor";
import { ThemedText as Text } from "../components/ThemedText";
import { useAppTheme } from "../context/ThemeContext";
import { listCompletedOutings, type CompletedOutingPhotoSource } from "../data/CompletedOutingPhotoSource";
import { SQLiteDiaryRepository } from "../data/SQLiteDiaryRepository";
import type { DiaryEntry } from "../types/diary";
import { SQLiteOutingPhotoRepository } from "../data/SQLiteOutingPhotoRepository";
import type { RootStackParamList } from "../navigation/RootNavigator";

const serviceRepository = new SQLiteOutingPhotoRepository();
const diaryRepository = new SQLiteDiaryRepository();

export function CompletedOutingsScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "CompletedOutings">) {
  const { colors } = useAppTheme();
  const [outings, setOutings] = useState<CompletedOutingPhotoSource[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    setStatus("loading");
    listCompletedOutings().then(
      (rows) => {
        if (!active) return;
        setOutings(rows);
        setStatus("ready");
      },
      () => {
        if (active) setStatus("error");
      },
    );
    return () => { active = false; };
  }, [attempt]));

  if (status === "loading") return <ActivityIndicator accessibilityLabel="외출 기록 불러오는 중" />;
  if (status === "error") return <Button title="외출 기록 불러오기 재시도" onPress={() => setAttempt((value) => value + 1)} />;

  return (
    <FlatList
      data={outings}
      keyExtractor={(outing) => outing.id}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      ListEmptyComponent={<Text>종료된 외출이 생기면 여기에서 사진을 연결할 수 있어요.</Text>}
      renderItem={({ item }) => (
        <Pressable accessibilityRole="button" onPress={() => navigation.navigate("OutingPhotos", { outing: item })}
          style={{ backgroundColor: colors.surface, borderRadius: 12, padding: 16, gap: 6 }}>
          <Text style={{ fontSize: 17, fontWeight: "700" }}>{new Date(item.startedAt).toLocaleDateString()} 외출</Text>
          <Text>{new Date(item.startedAt).toLocaleTimeString()} – {new Date(item.endedAt).toLocaleString()}</Text>
          <Text>사진 선택</Text>
        </Pressable>
      )}
    />
  );
}

export function OutingPhotosScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "OutingPhotos">) {
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const { outing } = route.params;
  const { colors } = useAppTheme();
  const [diaries, setDiaries] = useState<DiaryEntry[]>([]);
  const [diaryLoadFailed, setDiaryLoadFailed] = useState(false);
  const [diaryLoadAttempt, setDiaryLoadAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    setDiaryLoadFailed(false);
    diaryRepository.listDiariesByOuting(outing.id).then(
      (entries) => { if (active) setDiaries(entries); },
      () => { if (active) setDiaryLoadFailed(true); },
    );
    return () => { active = false; };
  }, [outing.id, diaryLoadAttempt]));
  usePreventRemove(saving || dirty, ({ data }) => {
    if (saving) return;
    Alert.alert("저장하지 않은 변경", "사진 선택을 저장하지 않고 나갈까요?", [
      { text: "계속 편집", style: "cancel" },
      { text: "나가기", style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1, padding: 16 }}>
      <View style={{ marginBottom: 8 }}>
        <Button title="외출 일기 작성" disabled={saving || dirty}
          onPress={() => navigation.navigate("CreateDiary", { outing })} />
        {diaryLoadFailed && <Button title="연결된 일기 불러오기 재시도"
          onPress={() => setDiaryLoadAttempt((attempt) => attempt + 1)} />}
        {diaries.length > 0 && (
          <ScrollView horizontal contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
            {diaries.map((diary) => (
              <Pressable key={diary.id} accessibilityRole="button" disabled={saving || dirty}
                onPress={() => navigation.navigate("DiaryDetail", { diary, location: diary.location ?? "" })}
                style={{ padding: 12, backgroundColor: colors.surface, borderRadius: 12 }}>
                <Text numberOfLines={1} style={{ maxWidth: 200 }}>{diary.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
      <OutingPhotoEditor key={outing.id} outingId={outing.id} actualOuting={outing}
        repository={serviceRepository} saving={saving} setSaving={setSaving} onDirtyChange={setDirty} />
    </SafeAreaView>
  );
}
