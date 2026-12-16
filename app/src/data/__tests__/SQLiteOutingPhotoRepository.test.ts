import { openDatabaseAsync } from "expo-sqlite";

import { SQLiteOutingPhotoRepository } from "../SQLiteOutingPhotoRepository";
import type { OutingPhotoSelection } from "../OutingPhotoSelection";

jest.mock("expo-sqlite", () => ({ openDatabaseAsync: jest.fn() }));

it("replaces the selection per Outing, deduplicates retries, and restores the saved order", async () => {
  const rows = new Map<string, string>();
  const runAsync = jest.fn(async (_sql: string, id: string, json: string) => { rows.set(id, json); });
  const getFirstAsync = jest.fn(async (_sql: string, id: string) => {
    const photos_json = rows.get(id);
    return photos_json === undefined ? null : { photos_json };
  });
  jest.mocked(openDatabaseAsync).mockResolvedValue({
    execAsync: jest.fn(),
    runAsync,
    getFirstAsync,
  } as unknown as Awaited<ReturnType<typeof openDatabaseAsync>>);

  const photo: OutingPhotoSelection = { assetId: "1", uri: "file:///photo", source: "candidate" };
  const manual: OutingPhotoSelection = { uri: "file:///manual", source: "manual" };
  const repository = new SQLiteOutingPhotoRepository("test.db");

  await expect(repository.replaceConfirmed("outing-a", [photo, manual, { ...photo, uri: "file:///duplicate" }]))
    .resolves.toEqual([photo, manual]);
  await repository.replaceConfirmed("outing-a", [photo, manual]);
  await repository.replaceConfirmed("outing-b", [photo]);

  const reopened = new SQLiteOutingPhotoRepository("test.db");
  expect(await reopened.listConfirmed("outing-a")).toEqual([photo, manual]);
  expect(await reopened.listConfirmed("outing-b")).toEqual([photo]);
  expect(await reopened.listConfirmed("missing")).toEqual([]);
  await reopened.replaceConfirmed("outing-a", []);
  expect(await reopened.listConfirmed("outing-a")).toEqual([]);
  expect(await reopened.listConfirmed("outing-b")).toEqual([photo]);
});
