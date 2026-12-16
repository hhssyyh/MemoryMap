import { useState } from "react";
import { Button, Modal, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OutingPhotoEditor } from "../components/OutingPhotoEditor";
import { listCompletedOutings, type CompletedOutingPhotoSource } from "../data/CompletedOutingPhotoSource";
import { SQLiteOutingPhotoRepository } from "../data/SQLiteOutingPhotoRepository";

const repository = new SQLiteOutingPhotoRepository("memory-map-dev-outing-photos.db");
const testOutingIds = ["dev-outing-1", "dev-outing-2"] as const;

export function OutingPhotoLookup({ onClose }: { onClose: () => void }) {
  const [outingId, setOutingId] = useState<string>(testOutingIds[0]);
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState<CompletedOutingPhotoSource[]>([]);
  const [loadingOutings, setLoadingOutings] = useState(false);
  const [outingMessage, setOutingMessage] = useState("");
  const actualOuting = completed.find((outing) => outing.id === outingId);
  const actualIndex = completed.findIndex((outing) => outing.id === outingId);

  async function openLatestOuting() {
    setLoadingOutings(true);
    setOutingMessage("");
    try {
      const outings = await listCompletedOutings(20);
      setCompleted(outings);
      if (outings[0]) setOutingId(outings[0].id);
      else setOutingMessage("종료된 실제 Outing이 없습니다.");
    } catch {
      setOutingMessage("종료된 Outing을 불러오지 못했습니다.");
    } finally {
      setLoadingOutings(false);
    }
  }

  return (
    <Modal onRequestClose={() => { if (!saving) onClose(); }}>
      <SafeAreaView style={{ flex: 1, padding: 16, backgroundColor: "#fff" }}>
        <Button title="닫기" disabled={saving} onPress={onClose} />
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          {testOutingIds.map((id) => (
            <Button key={id} title={id} disabled={saving || loadingOutings || id === outingId} onPress={() => setOutingId(id)} />
          ))}
        </View>
        <Button title="최근 종료된 실제 Outing 열기" disabled={saving || loadingOutings}
          onPress={() => void openLatestOuting()} />
        {outingMessage ? <Text accessibilityLiveRegion="polite">{outingMessage}</Text> : null}
        {actualOuting && completed.length > 1 && (
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Button title="더 최근" disabled={saving || loadingOutings || actualIndex === 0}
              onPress={() => setOutingId(completed[actualIndex - 1]!.id)} />
            <Text>{actualIndex + 1} / {completed.length}</Text>
            <Button title="더 이전" disabled={saving || loadingOutings || actualIndex === completed.length - 1}
              onPress={() => setOutingId(completed[actualIndex + 1]!.id)} />
          </View>
        )}
        <OutingPhotoEditor key={outingId} outingId={outingId} actualOuting={actualOuting}
          repository={repository} saving={saving} switchingOuting={loadingOutings} setSaving={setSaving} />
      </SafeAreaView>
    </Modal>
  );
}
