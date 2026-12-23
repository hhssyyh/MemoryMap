import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Button, FlatList, Image, Linking, Pressable, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";

import { ThemedText as Text } from "./ThemedText";
import { useAppTheme } from "../context/ThemeContext";
import type { CompletedOutingPhotoSource } from "../data/CompletedOutingPhotoSource";
import { listOutingPhotoCandidates, type OutingPhotoCandidate } from "../data/OutingPhotoCandidates";
import { outingPhotoKey, type OutingPhotoSelection } from "../data/OutingPhotoSelection";
import type { SQLiteOutingPhotoRepository } from "../data/SQLiteOutingPhotoRepository";

const dayMs = 24 * 60 * 60 * 1000;

export function OutingPhotoEditor({ outingId, actualOuting, repository, saving, switchingOuting = false, setSaving, onDirtyChange }: {
  outingId: string;
  actualOuting?: CompletedOutingPhotoSource;
  saving: boolean;
  repository: SQLiteOutingPhotoRepository;
  switchingOuting?: boolean;
  setSaving: (saving: boolean) => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [endTime, setEndTime] = useState(() => actualOuting?.endedAt ?? new Date().toISOString());
  const [startTime, setStartTime] = useState(() => actualOuting?.startedAt ?? new Date(Date.now() - dayMs).toISOString());
  const [assets, setAssets] = useState<OutingPhotoCandidate[]>([]);
  const [nextCursor, setNextCursor] = useState<string>();
  const [message, setMessage] = useState("");
  const [permissionRequired, setPermissionRequired] = useState(false);
  const [previewRevision, setPreviewRevision] = useState(0);
  const [loading, setLoading] = useState(false);
  const lookingUp = useRef(false);
  const [selected, setSelected] = useState<OutingPhotoSelection[]>([]);
  const [excluded, setExcluded] = useState<Set<string>>(() => new Set());
  const [confirmed, setConfirmed] = useState<OutingPhotoSelection[]>();
  const [reviewExcluded, setReviewExcluded] = useState(false);
  const [picking, setPicking] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const savingRef = useRef(false);
  const dirty = confirmed !== undefined && (
    selected.length !== confirmed.length || selected.some((photo, index) => photo !== confirmed[index])
  );
  const busy = loading || picking || restoring || saving || switchingOuting;

  useEffect(() => {
    let active = true;
    repository.listConfirmed(outingId).then(
      (saved) => {
        if (!active) return;
        setSelected(saved);
        setConfirmed(saved);
        setRestoreError(false);
        setRestoring(false);
      },
      () => {
        if (!active) return;
        setRestoreError(true);
        setRestoring(false);
      },
    );
    return () => { active = false; };
  }, [outingId, repository, restoreAttempt]);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  async function confirmSelection() {
    if (savingRef.current || busy || restoreError || !dirty) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const saved = await repository.replaceConfirmed(outingId, selected);
      setSelected(saved);
      setConfirmed(saved);
      setMessage("");
    } catch {
      setMessage("확정 사진을 저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function resetSelection() {
    setExcluded(new Set());
    setReviewExcluded(false);
  }

  function deselect(key: string) {
    setSelected((previous) => previous.filter((photo) => outingPhotoKey(photo) !== key));
  }

  function toggleCandidate(photo: OutingPhotoCandidate) {
    const key = outingPhotoKey(photo);
    setSelected((previous) => previous.some((item) => outingPhotoKey(item) === key)
      ? previous.filter((item) => outingPhotoKey(item) !== key)
      : [...previous, { ...photo, source: "candidate" }]);
  }

  function toggleExclusion(photo: OutingPhotoCandidate) {
    deselect(outingPhotoKey(photo));
    setExcluded((previous) => {
      const next = new Set(previous);
      if (next.has(photo.assetId)) next.delete(photo.assetId);
      else next.add(photo.assetId);
      return next;
    });
  }

  async function pickPhotos(replaceKey?: string) {
    setPicking(true);
    setMessage("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: !replaceKey,
      });
      if (result.canceled) return;
      const picked = result.assets.map(({ assetId, uri, fileName, width, height }): OutingPhotoSelection => {
        const candidate = assets.find((photo) => photo.assetId === assetId || photo.uri === uri);
        return {
          assetId: assetId ?? candidate?.assetId,
          uri,
          filename: fileName ?? candidate?.filename,
          createdTime: candidate?.createdTime,
          width,
          height,
          source: "manual",
        };
      });
      if (replaceKey) {
        const replacement = picked[0];
        if (!replacement) return;
        const replacementKey = outingPhotoKey(replacement);
        if (selected.some((photo) => {
          const key = outingPhotoKey(photo);
          return key !== replaceKey && key === replacementKey;
        })) {
          setMessage("이미 선택한 사진입니다.");
          return;
        }
        setSelected((previous) => previous.map((photo) =>
          outingPhotoKey(photo) === replaceKey ? replacement : photo));
      } else {
        setSelected((previous) => {
          const next = new Map(previous.map((photo) => [outingPhotoKey(photo), photo]));
          for (const photo of picked) {
            const key = outingPhotoKey(photo);
            if (!next.has(key)) next.set(key, photo);
          }
          return [...next.values()];
        });
      }
    } catch {
      setMessage("사진을 추가하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setPicking(false);
    }
  }

  const load = useCallback(async (cursor?: string, requestPermission = !cursor) => {
    if (lookingUp.current) return;
    lookingUp.current = true;
    setLoading(true);
    setMessage("");
    if (!cursor) {
      setPreviewRevision((revision) => revision + 1);
      setAssets([]);
      setNextCursor(undefined);
    }
    try {
      const result = await listOutingPhotoCandidates(
        { startTime: Date.parse(startTime), endTime: Date.parse(endTime) },
        { cursor, requestPermission },
      );
      setPermissionRequired(result.status === "permission_required");
      if (result.status === "ready") {
        setAssets((previous) => Array.from(new Map(
          [...previous, ...result.assets].map((asset) => [asset.assetId, asset]),
        ).values()));
        setNextCursor(result.nextCursor);
        const scope = result.limited ? "제한된 사진 접근. " : "";
        setMessage(scope + (result.assets.length ? "" : result.nextCursor
          ? "이 페이지에 후보가 없습니다. 다음 페이지를 확인할 수 있습니다."
          : cursor ? "조회가 끝났습니다." : "이 시간 범위에 사진이 없습니다."));
      } else {
        setAssets([]);
        setNextCursor(undefined);
        setMessage(result.status === "permission_required"
          ? result.canAskAgain ? "사진 조회 권한이 필요합니다." : "기기 설정에서 사진 접근을 허용해 주세요."
          : result.status === "unavailable" ? "이 환경에서 사진 보관함을 사용할 수 없습니다."
          : "유효한 시작·종료 시각을 입력해 주세요.");
      }
    } catch {
      setMessage("사진을 조회하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      lookingUp.current = false;
      setLoading(false);
    }
  }, [startTime, endTime]);

  useEffect(() => {
    if (!actualOuting) return;
    void load();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void load(undefined, false);
    });
    return () => subscription.remove();
  }, [actualOuting, load]);

  const { colors } = useAppTheme();

  return (
    <View style={{ flex: 1 }}>
      {actualOuting ? <Text>{new Date(startTime).toLocaleString()} – {new Date(endTime).toLocaleString()}</Text> : <Text>개발용 Outing 사진 조회</Text>}
      {restoreError && <Button title="저장된 사진 불러오기 재시도" onPress={() => {
        setRestoring(true);
        setRestoreError(false);
        setRestoreAttempt((attempt) => attempt + 1);
      }} />}
      {!actualOuting && (
        <>
          <Text>시작 시각 (ISO 8601)</Text>
          <TextInput accessibilityLabel="시작 시각" value={startTime} editable={!busy && !actualOuting}
            autoCapitalize="none" autoCorrect={false} onChangeText={(value) => {
              resetSelection();
              setStartTime(value);
              setNextCursor(undefined);
              setAssets([]);
              setMessage("");
            }} />
          <Text>종료 시각 (ISO 8601)</Text>
          <TextInput accessibilityLabel="종료 시각" value={endTime} editable={!busy && !actualOuting}
            autoCapitalize="none" autoCorrect={false} onChangeText={(value) => {
              resetSelection();
              setEndTime(value);
              setNextCursor(undefined);
              setAssets([]);
              setMessage("");
            }} />
        </>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
        <Button title={loading ? "조회 중" : "후보 새로고침"} disabled={busy || restoreError} onPress={() => void load()} />
        <Button title="사진 추가" disabled={busy || restoreError} onPress={() => void pickPhotos()} />
      </View>
      <Text accessibilityLiveRegion="polite">{message || `후보 ${assets.length}장`}</Text>
      {permissionRequired && (
        <Button title="사진 접근 설정 열기" onPress={() => {
          void Linking.openSettings().catch(() => setMessage("설정을 열지 못했습니다. 기기 설정에서 사진 접근을 확인해 주세요."));
        }} />
      )}
      {(reviewExcluded || excluded.size > 0) && (
        <Button title={reviewExcluded ? "후보 보기" : `제외한 사진 보기 (${excluded.size})`}
          onPress={() => setReviewExcluded(!reviewExcluded)} />
      )}
      <FlatList
        keyboardShouldPersistTaps="handled"
        data={assets.filter((photo) => excluded.has(photo.assetId) === reviewExcluded)}
        extraData={selected}
        ListHeaderComponent={selected.length ? (
          <View>
            <Text>선택한 사진</Text>
            {selected.map((photo) => (
              <View key={outingPhotoKey(photo)} style={{ flexDirection: "row", alignItems: "center" }}>
                <SelectionPreview key={`${photo.uri}:${previewRevision}`} uri={photo.uri}
                  onReplace={() => void pickPhotos(outingPhotoKey(photo))} disabled={busy} />
                <Text style={{ flex: 1 }}>{photo.filename ?? "사진"}{photo.source === "manual" ? " · 수동 추가" : ""}</Text>
                <Button title="해제" disabled={busy} onPress={() => deselect(outingPhotoKey(photo))} />
              </View>
            ))}
            <Text>{reviewExcluded ? "제외한 사진" : "후보 사진"}</Text>
          </View>
        ) : null}
        keyExtractor={(item) => item.assetId}
        renderItem={({ item }) => {
          const isSelected = selected.some((photo) => outingPhotoKey(photo) === outingPhotoKey(item));
          return (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 4, padding: 8, backgroundColor: colors.surface, borderRadius: 12 }}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={item.filename ?? "후보 사진"}
                accessibilityState={{ checked: isSelected, disabled: busy || reviewExcluded }}
                disabled={busy || reviewExcluded}
                onPress={() => toggleCandidate(item)}
                style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Image source={{ uri: item.uri }} style={{ width: 56, height: 56, backgroundColor: colors.border }} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1}>{item.filename}</Text>
                  <Text>{new Date(item.createdTime).toLocaleString()}</Text>
                  {!reviewExcluded && <Text>{isSelected ? "✓ 선택됨" : "눌러서 선택"}</Text>}
                </View>
              </Pressable>
              <Button title={reviewExcluded ? "복원" : "제외"} disabled={busy} onPress={() => toggleExclusion(item)} />
            </View>
          );
        }}
        ListFooterComponent={!reviewExcluded && nextCursor ? (
          <Button title="다음 페이지" disabled={busy || restoreError} onPress={() => void load(nextCursor)} />
        ) : null}
      />
      <View style={{ gap: 4, paddingTop: 8, borderTopWidth: 1, borderColor: colors.border }}>
        <Button title={`선택 확정 (${selected.length}장)`} disabled={busy || restoreError || !dirty}
          onPress={() => void confirmSelection()} />
        {confirmed && <Text accessibilityLiveRegion="polite">저장된 확정 사진 {confirmed.length}장{dirty ? " · 저장하지 않은 변경 있음" : ""}</Text>}
      </View>
    </View>
  );
}

function SelectionPreview({ uri, onReplace, disabled }: {
  uri: string;
  onReplace: () => void;
  disabled: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return (
    <View>
      <Text>미리보기 불가</Text>
      <Button title="사진 다시 선택" disabled={disabled} onPress={onReplace} />
    </View>
  );
  return <Image source={{ uri }} style={{ width: 48, height: 48 }} onError={() => setFailed(true)} />;
}
