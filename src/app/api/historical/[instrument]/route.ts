import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { createInterface } from "node:readline";
import path from "node:path";

type Instrument = "eurusd" | "xauusd" | "usatechidxusd";
type Timeframe = "MN1" | "W1" | "D1" | "H4" | "H1";

type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

const instruments: Record<Instrument, string> = {
  eurusd: "eurusd",
  xauusd: "xauusd",
  usatechidxusd: "usatechidxusd",
};

const intervals: Record<Timeframe, number> = {
  MN1: 30 * 24 * 60 * 60,
  W1: 7 * 24 * 60 * 60,
  D1: 24 * 60 * 60,
  H4: 4 * 60 * 60,
  H1: 60 * 60,
};

const baseYears = [2018, 2019, 2020, 2021, 2022, 2023] as const;
const extensionYears = [2024, 2025] as const;
const legacyFileStart = "2024-01-01-2026-01-01";
const candleCache = new Map<string, { signature: string; candles: Candle[]; dateRange: string }>();
const inFlight = new Map<string, Promise<{ candles: Candle[]; dateRange: string }>>();

function annualFileName(instrument: Instrument, year: number): string {
  return `${instruments[instrument]}-m1-bid-${year}-01-01-${year + 1}-01-01.csv`;
}

function legacyFileName(instrument: Instrument): string {
  return `${instruments[instrument]}-m1-bid-${legacyFileStart}.csv`;
}

function bucketStart(timestamp: number, timeframe: Timeframe): number {
  const date = new Date(timestamp * 1000);
  if (timeframe === "MN1") {
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1) / 1000;
  }
  if (timeframe === "W1") {
    const daysSinceMonday = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - daysSinceMonday);
    date.setUTCHours(0, 0, 0, 0);
    return date.getTime() / 1000;
  }
  return Math.floor(timestamp / intervals[timeframe]) * intervals[timeframe];
}

async function resolveDataFiles(instrument: Instrument): Promise<{ paths: string[]; dateRange: string }> {
  const directory = path.join(process.cwd(), "data", "historical");
  const entries = new Set(await readdir(directory));
  const baseNames = baseYears.map((year) => annualFileName(instrument, year));
  const extensionNames = extensionYears.map((year) => annualFileName(instrument, year));
  const presentBase = baseNames.filter((name) => entries.has(name));
  const presentExtension = extensionNames.filter((name) => entries.has(name));
  const legacyName = legacyFileName(instrument);
  const hasLegacy = entries.has(legacyName);

  if (presentBase.length > 0 && presentBase.length !== baseYears.length) {
    const missing = baseNames.filter((name) => !entries.has(name));
    throw new Error(`Historical archive is incomplete. Missing: ${missing.join(", ")}`);
  }

  if (presentExtension.length > 0 && presentExtension.length !== extensionYears.length) {
    const missing = extensionNames.filter((name) => !entries.has(name));
    throw new Error(`Historical archive is incomplete. Missing: ${missing.join(", ")}`);
  }

  if (presentBase.length === baseYears.length) {
    const paths = baseNames.map((name) => path.join(directory, name));
    if (presentExtension.length === extensionYears.length) {
      paths.push(...extensionNames.map((name) => path.join(directory, name)));
      return { paths, dateRange: "2018-01-01 to 2026-01-01" };
    }
    if (hasLegacy) {
      paths.push(path.join(directory, legacyName));
      return { paths, dateRange: "2018-01-01 to 2026-01-01" };
    }
    return { paths, dateRange: "2018-01-01 to 2024-01-01" };
  }

  if (hasLegacy) {
    return {
      paths: [path.join(directory, legacyName)],
      dateRange: "2024-01-01 to 2026-01-01",
    };
  }

  throw new Error("No historical CSV files were found for this instrument.");
}

async function loadCandles(paths: string[], timeframe: Timeframe): Promise<Candle[]> {
  const candles: Candle[] = [];
  let current: Candle | null = null;
  let currentBucket = -1;

  for (const filePath of paths) {
    const lines = createInterface({
      input: createReadStream(filePath, { encoding: "utf8" }),
      crlfDelay: Infinity,
    });

    for await (const row of lines) {
      if (!row || row.startsWith("timestamp,")) continue;
      const columns = row.split(",");
      if (columns.length < 5) continue;

      const timestampMs = Number(columns[0]);
      const open = Number(columns[1]);
      const high = Number(columns[2]);
      const low = Number(columns[3]);
      const close = Number(columns[4]);

      if (
        !Number.isSafeInteger(timestampMs) ||
        timestampMs <= 0 ||
        !Number.isFinite(open) ||
        !Number.isFinite(high) ||
        !Number.isFinite(low) ||
        !Number.isFinite(close) ||
        open <= 0 ||
        high <= 0 ||
        low <= 0 ||
        close <= 0 ||
        high < low ||
        high < Math.max(open, close) ||
        low > Math.min(open, close)
      ) continue;

      const timestamp = Math.floor(timestampMs / 1000);
      const bucket = bucketStart(timestamp, timeframe);

      if (bucket !== currentBucket) {
        current = { time: bucket, open, high, low, close };
        candles.push(current);
        currentBucket = bucket;
      } else if (current) {
        current.high = Math.max(current.high, high);
        current.low = Math.min(current.low, low);
        current.close = close;
      }
    }
  }

  return candles;
}

async function getCandles(instrument: Instrument, timeframe: Timeframe): Promise<{ candles: Candle[]; dateRange: string }> {
  const key = `${instrument}:${timeframe}`;
  const resolved = await resolveDataFiles(instrument);
  const fileStats = await Promise.all(resolved.paths.map((filePath) => stat(filePath)));
  const signature = fileStats.map((item) => `${item.size}:${item.mtimeMs}`).join("|");
  const cached = candleCache.get(key);

  if (cached?.signature === signature) {
    return { candles: cached.candles, dateRange: cached.dateRange };
  }

  const pending = inFlight.get(key);
  if (pending) return pending;

  const task = loadCandles(resolved.paths, timeframe).then((candles) => {
    const result = { candles, dateRange: resolved.dateRange };
    candleCache.set(key, { signature, ...result });
    return result;
  }).finally(() => {
    inFlight.delete(key);
  });

  inFlight.set(key, task);
  return task;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ instrument: string }> },
) {
  const { instrument: requestedInstrument } = await params;
  const instrument = requestedInstrument.toLowerCase() as Instrument;

  if (!Object.hasOwn(instruments, instrument)) {
    return Response.json({ error: "Unknown instrument." }, { status: 404 });
  }

  const searchParams = new URL(request.url).searchParams;
  const requestedTimeframe = searchParams.get("timeframe") ?? "H1";

  if (!Object.hasOwn(intervals, requestedTimeframe)) {
    return Response.json({ error: "Unknown timeframe." }, { status: 400 });
  }

  try {
    const { candles, dateRange } = await getCandles(instrument, requestedTimeframe as Timeframe);
    if (candles.length === 0) {
      return Response.json(
        { error: "The historical files contain no valid candles." },
        { status: 422 },
      );
    }

    return Response.json({
      instrument,
      timeframe: requestedTimeframe,
      source: "Dukascopy",
      dateRange,
      count: candles.length,
      candles,
    }, {
      headers: {
        "Cache-Control": "private, max-age=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("Historical data load failed:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Historical data files could not be read." },
      { status: 500 },
    );
  }
}
