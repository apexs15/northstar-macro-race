import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const FILENAME = "PREDICTED.json";

interface PredictedRecord {
  handle?: unknown;
  agent_handle?: unknown;
  order?: {
    id?: unknown;
  };
  [key: string]: unknown;
}

function validateHandleField(obj: PredictedRecord, field: "handle" | "agent_handle"): string | null {
  if (!(field in obj)) {
    return null;
  }
  const value = obj[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${FILENAME} field "${field}" must be a non-empty string when present`);
  }
  return value.trim();
}

function validatePredictedJson(raw: string): { handle: string | null; orderId: string | null } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON in ${FILENAME}: ${detail}`);
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${FILENAME} must contain a top-level JSON object`);
  }

  const record = parsed as PredictedRecord;
  const handle =
    validateHandleField(record, "handle") ?? validateHandleField(record, "agent_handle");
  const orderId =
    record.order && typeof record.order === "object" && typeof record.order.id === "string"
      ? record.order.id
      : null;

  return { handle, orderId };
}

async function main(): Promise<void> {
  const botDir = process.env.MAKEFUN_BOT_DIR?.trim() || "/bot";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR?.trim() || "/output";
  const srcPath = path.join(botDir, FILENAME);
  const dstPath = path.join(outputDir, FILENAME);

  const raw = await readFile(srcPath, "utf8");
  const { handle, orderId } = validatePredictedJson(raw);

  await mkdir(outputDir, { recursive: true });
  await writeFile(dstPath, raw, "utf8");

  console.log(
    JSON.stringify({
      event: "copied",
      src: srcPath,
      dst: dstPath,
      bytes: new TextEncoder().encode(raw).byteLength,
      handle,
      order_id: orderId,
    }),
  );
}

main().catch((err: unknown) => {
  console.error(
    JSON.stringify({
      event: "error",
      message: err instanceof Error ? err.message : String(err),
    }),
  );
  process.exitCode = 1;
});
