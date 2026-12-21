import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as Location from "expo-location";
import { ActivityIndicator, Alert, Button, FlatList, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText as Text } from "../components/ThemedText";
import { useAppTheme } from "../context/ThemeContext";
import { SQLiteSubPointRepository, type SubPoint } from "../data/SQLiteSubPointRepository";
import type { RootStackParamList } from "../navigation/RootNavigator";

const repository = new SQLiteSubPointRepository();
const defaultRadius = "150";

export function SubPointsScreen({ route }: NativeStackScreenProps<RootStackParamList, "SubPoints">) {
  const { tripId } = route.params;
  const { colors } = useAppTheme();
  const [points, setPoints] = useState<SubPoint[]>();
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [editingId, setEditingId] = useState<string>();
  const [name, setName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radius, setRadius] = useState(defaultRadius);
  const [busy, setBusy] = useState(false);
  const actionLock = useRef(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setError(false);
    repository.listByTrip(tripId).then(
      (rows) => { if (active) setPoints(rows); },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [tripId, revision]));

  function edit(point?: SubPoint) {
    setEditingId(point?.id);
    setName(point?.name ?? "");
    setLatitude(point ? String(point.latitude) : "");
    setLongitude(point ? String(point.longitude) : "");
    setRadius(point ? String(point.radiusMeters) : defaultRadius);
  }

  async function runAction(action: () => Promise<void>, errorTitle: string) {
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    try {
      await action();
    } catch {
      Alert.alert(errorTitle, "다시 시도해 주세요.");
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  function useCurrentLocation() {
    void runAction(async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("위치 권한이 필요합니다", "기기 설정에서 권한을 허용하거나 좌표를 직접 입력해 주세요.");
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLatitude(String(coords.latitude));
      setLongitude(String(coords.longitude));
    }, "현재 위치를 가져오지 못했습니다");
  }

  function save() {
    const lat = Number(latitude);
    const lng = Number(longitude);
    const meters = Number(radius);
    if (!name.trim() || !latitude.trim() || !longitude.trim() || !radius.trim()
      || !Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180
      || !Number.isFinite(meters) || meters <= 0) {
      Alert.alert("숙소 정보를 확인해 주세요", "이름, 유효한 위도·경도, 0보다 큰 반경을 입력해 주세요.");
      return;
    }
    void runAction(async () => {
      await repository.save(tripId, { name, latitude: lat, longitude: lng, radiusMeters: meters }, editingId);
      edit();
      setRevision((value) => value + 1);
    }, "숙소를 저장하지 못했습니다");
  }

  const inputStyle = { color: colors.text, backgroundColor: colors.surface, borderRadius: 12, padding: 12 };

  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <FlatList
        data={points}
        keyExtractor={(point) => point.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={
          <View style={{ gap: 8 }}>
            <Text style={{ fontWeight: "700" }}>{editingId ? "숙소 수정" : "숙소 등록"}</Text>
            <TextInput accessibilityLabel="숙소 이름" placeholder="숙소 이름" placeholderTextColor={colors.textMuted}
              value={name} onChangeText={setName} editable={!busy} maxLength={80} style={inputStyle} />
            <Button title="현재 위치 사용" disabled={busy} onPress={useCurrentLocation} />
            <Text>위도</Text>
            <TextInput accessibilityLabel="위도" keyboardType="numbers-and-punctuation" value={latitude}
              onChangeText={setLatitude} editable={!busy} style={inputStyle} />
            <Text>경도</Text>
            <TextInput accessibilityLabel="경도" keyboardType="numbers-and-punctuation" value={longitude}
              onChangeText={setLongitude} editable={!busy} style={inputStyle} />
            <Text>반경 (m)</Text>
            <TextInput accessibilityLabel="반경 (미터)" keyboardType="decimal-pad" value={radius}
              onChangeText={setRadius} editable={!busy} style={inputStyle} />
            <Button title={editingId ? "수정 저장" : "숙소 저장"} disabled={busy || !points || error} onPress={save} />
            {editingId && <Button title="수정 취소" disabled={busy} onPress={() => edit()} />}
            <Text style={{ fontWeight: "700" }}>등록된 숙소</Text>
            {error && <Button title="숙소 목록 다시 불러오기" onPress={() => setRevision((value) => value + 1)} />}
          </View>
        }
        ListEmptyComponent={error ? null : points ? <Text>아직 등록된 숙소가 없어요.</Text> : <ActivityIndicator />}
        renderItem={({ item }) => (
          <View style={{ padding: 12, borderRadius: 12, backgroundColor: colors.surface }}>
            <Text style={{ fontWeight: "700" }}>{item.name}</Text>
            <Text>{item.latitude.toFixed(5)}, {item.longitude.toFixed(5)} · 반경 {item.radiusMeters}m</Text>
            <Button title="수정" disabled={busy} onPress={() => edit(item)} />
          </View>
        )}
      />
    </SafeAreaView>
  );
}
