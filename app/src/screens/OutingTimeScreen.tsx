import { useRef, useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Alert, Button, ScrollView, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText as Text } from "../components/ThemedText";
import { useAppTheme } from "../context/ThemeContext";
import { formatOutingLocalTime, parseOutingLocalTime, saveManualOutingTimes } from "../data/ManualOutingRepository";
import type { RootStackParamList } from "../navigation/RootNavigator";

export function OutingTimeScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "OutingTime">) {
  const { colors } = useAppTheme();
  const outing = route.params?.outing;
  const [start, setStart] = useState(() => formatOutingLocalTime(new Date(outing?.startedAt ?? Date.now())));
  const [end, setEnd] = useState(() => formatOutingLocalTime(new Date(outing?.endedAt ?? Date.now())));
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const inputStyle = { color: colors.text, backgroundColor: colors.surface, borderRadius: 12, padding: 12 };

  async function save() {
    if (saveLock.current) return;
    // Keep the stored seconds when the displayed minute was left untouched.
    const startedAt = outing && start.trim() === formatOutingLocalTime(new Date(outing.startedAt))
      ? outing.startedAt : parseOutingLocalTime(start);
    const endedAt = outing && end.trim() === formatOutingLocalTime(new Date(outing.endedAt))
      ? outing.endedAt : parseOutingLocalTime(end);
    if (!startedAt || !endedAt || startedAt > endedAt || Date.parse(endedAt) > Date.now()) {
      Alert.alert("시간을 확인해 주세요", "시작과 종료를 YYYY-MM-DD HH:mm 형식으로 입력하고 종료를 현재 시각 이내로 지정해 주세요.");
      return;
    }
    saveLock.current = true;
    setSaving(true);
    try {
      if (!(await saveManualOutingTimes(startedAt, endedAt, outing))) {
        Alert.alert("외출 기록이 변경됐습니다", "목록에서 외출을 다시 열고 수정해 주세요.");
        return;
      }
      if (navigation.isFocused()) navigation.goBack();
    } catch {
      Alert.alert("외출을 저장하지 못했습니다", "다시 시도해 주세요.");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text>기기 현지 시각 · YYYY-MM-DD HH:mm</Text>
        <Text>시작</Text>
        <TextInput accessibilityLabel="외출 시작 시각" value={start} onChangeText={setStart}
          editable={!saving} autoCorrect={false} style={inputStyle} />
        <Text>종료</Text>
        <TextInput accessibilityLabel="외출 종료 시각" value={end} onChangeText={setEnd}
          editable={!saving} autoCorrect={false} style={inputStyle} />
        {outing && <Text>새 시간 범위로 사진 후보를 조회하며, 확정 사진과 일기는 유지됩니다.</Text>}
        <Button title={saving ? "저장 중" : "저장"} disabled={saving} onPress={() => void save()} />
      </ScrollView>
    </SafeAreaView>
  );
}
