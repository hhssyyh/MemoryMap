import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ActivityIndicator, Alert, Button, FlatList, Pressable, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText as Text } from "../components/ThemedText";
import { useAppTheme } from "../context/ThemeContext";
import { SQLiteTripRepository, type Trip, type TripOuting } from "../data/SQLiteTripRepository";
import type { RootStackParamList } from "../navigation/RootNavigator";

const repository = new SQLiteTripRepository();

function TripNameField({ name, setName, busy, submit, label }: {
  name: string;
  setName: (name: string) => void;
  busy: boolean;
  submit: () => void;
  label: string;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 8, marginBottom: 8 }}>
      <TextInput
        accessibilityLabel="여행 이름"
        placeholder="여행 이름"
        placeholderTextColor={colors.textMuted}
        value={name}
        onChangeText={setName}
        editable={!busy}
        maxLength={80}
        style={{ color: colors.text, backgroundColor: colors.surface, borderRadius: 12, padding: 12 }}
      />
      <Button title={label} disabled={busy || !name.trim()} onPress={submit} />
    </View>
  );
}

export function TripsScreen({ navigation }: NativeStackScreenProps<RootStackParamList, "Trips">) {
  const { colors } = useAppTheme();
  const [trips, setTrips] = useState<Trip[]>();
  const [name, setName] = useState("");
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setError(false);
    repository.listTrips().then(
      (rows) => { if (active) setTrips(rows); },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [revision]));

  async function createTrip() {
    if (saveLock.current || !name.trim()) return;
    saveLock.current = true;
    setSaving(true);
    try {
      const id = await repository.createTrip(name);
      setName("");
      if (navigation.isFocused()) navigation.navigate("TripDetail", { tripId: id });
    } catch {
      Alert.alert("여행을 만들지 못했습니다", "다시 시도해 주세요.");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <FlatList
        data={trips}
        keyExtractor={(trip) => trip.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={
          <TripNameField name={name} setName={setName} busy={saving} submit={() => void createTrip()} label="여행 만들기" />
        }
        ListEmptyComponent={error
          ? <Button title="여행 목록 다시 불러오기" onPress={() => setRevision((value) => value + 1)} />
          : trips ? <Text>아직 등록된 여행이 없어요.</Text> : <ActivityIndicator />}
        ListFooterComponent={trips?.length && error
          ? <Button title="여행 목록 다시 불러오기" onPress={() => setRevision((value) => value + 1)} />
          : null}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" disabled={saving}
            onPress={() => navigation.navigate("TripDetail", { tripId: item.id })}
            style={{ padding: 16, borderRadius: 12, backgroundColor: colors.surface }}>
            <Text style={{ fontWeight: "700", fontSize: 17 }}>{item.name}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

export function TripDetailScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "TripDetail">) {
  const { tripId } = route.params;
  const { colors } = useAppTheme();
  const [trip, setTrip] = useState<Trip | null>();
  const [outings, setOutings] = useState<TripOuting[]>([]);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [nameDraft, setNameDraft] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setError(false);
    Promise.all([repository.getTrip(tripId), repository.listCompletedOutings()]).then(
      ([record, rows]) => {
        if (!active) return;
        setTrip(record);
        setOutings(rows);
      },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [tripId, revision]));

  async function save(action: () => Promise<void>) {
    if (saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    try {
      await action();
    } catch {
      Alert.alert("변경을 저장하지 못했습니다", "다시 시도해 주세요.");
    } finally {
      setRevision((value) => value + 1);
      saveLock.current = false;
      setSaving(false);
    }
  }

  function changeMembership(outing: TripOuting, nextTripId: string | null) {
    const apply = () => void save(async () => {
      if (!(await repository.setOutingTrip(outing.id, outing.tripId, nextTripId))) {
        Alert.alert("외출 소속이 변경됐습니다", "갱신된 목록에서 다시 선택해 주세요.");
        return;
      }
      setOutings((rows) => rows.map((row) => row.id === outing.id
        ? { ...row, tripId: nextTripId, tripName: nextTripId ? trip?.name ?? null : null }
        : row));
    });
    if (nextTripId && outing.tripId && outing.tripId !== nextTripId) {
      Alert.alert("외출 옮기기", `이 외출을 ‘${outing.tripName ?? "기존 여행"}’에서 현재 여행으로 옮길까요?`, [
        { text: "취소", style: "cancel" },
        { text: "옮기기", onPress: apply },
      ]);
    } else {
      apply();
    }
  }

  function confirmDeleteTrip() {
    Alert.alert("빈 여행 삭제", "이 여행과 등록된 숙소를 삭제할까요?", [
      { text: "취소", style: "cancel" },
      {
        text: "삭제",
        style: "destructive",
        onPress: () => void save(async () => {
          if (!(await repository.deleteEmptyTrip(tripId))) {
            Alert.alert("여행을 삭제할 수 없습니다", "여행에 연결된 외출이 있는지 확인해 주세요.");
            return;
          }
          if (navigation.isFocused()) navigation.goBack();
        }),
      },
    ]);
  }

  if (error) return <Button title="여행 다시 불러오기" onPress={() => setRevision((value) => value + 1)} />;
  if (trip === undefined) return <ActivityIndicator accessibilityLabel="여행 불러오는 중" />;
  if (trip === null) return <Text style={{ padding: 16 }}>여행을 찾을 수 없어요.</Text>;

  const displayedOutings = outings.filter((outing) => adding ? outing.tripId !== tripId : outing.tripId === tripId);

  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <FlatList
        data={displayedOutings}
        keyExtractor={(outing) => outing.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 24, fontWeight: "700" }}>{trip.name}</Text>
            <Button title="숙소 관리" disabled={saving} onPress={() => navigation.navigate("SubPoints", { tripId })} />
            {nameDraft === undefined ? (
              <Button title="여행 이름 수정" disabled={saving} onPress={() => setNameDraft(trip.name)} />
            ) : (
              <>
                <TripNameField name={nameDraft} setName={setNameDraft} busy={saving} label="이름 저장"
                  submit={() => void save(async () => {
                    await repository.renameTrip(tripId, nameDraft);
                    setTrip({ ...trip, name: nameDraft.trim() });
                    setNameDraft(undefined);
                  })} />
                <Button title="이름 수정 취소" disabled={saving} onPress={() => setNameDraft(undefined)} />
              </>
            )}
            <Button title={adding ? "여행에 묶인 외출 보기" : "종료된 외출 추가"} disabled={saving}
              onPress={() => setAdding((value) => !value)} />
            <Text style={{ fontWeight: "700" }}>{adding ? "추가할 외출" : "여행에 묶인 외출"}</Text>
          </View>
        }
        ListEmptyComponent={<Text>{adding ? "추가할 종료된 외출이 없어요." : "아직 묶인 외출이 없어요."}</Text>}
        ListFooterComponent={!adding && displayedOutings.length === 0
          ? <Button title="빈 여행 삭제" disabled={saving} onPress={confirmDeleteTrip} />
          : null}
        renderItem={({ item }) => (
          <View style={{ padding: 12, gap: 8, borderRadius: 12, backgroundColor: colors.surface }}>
            <Text>{new Date(item.startedAt).toLocaleString()} – {new Date(item.endedAt).toLocaleString()}</Text>
            {adding ? (
              <>
                {item.tripName && <Text>현재 여행 · {item.tripName}</Text>}
                <Button title={item.tripId ? "이 여행으로 옮기기" : "여행에 추가"} disabled={saving}
                  onPress={() => changeMembership(item, tripId)} />
              </>
            ) : (
              <>
                <Button title="사진·일기 열기" disabled={saving}
                  onPress={() => navigation.navigate("OutingPhotos", { outing: item })} />
                <Button title="여행에서 해제" disabled={saving} onPress={() => changeMembership(item, null)} />
              </>
            )}
          </View>
        )}
      />
    </SafeAreaView>
  );
}
