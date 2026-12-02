
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { readPointsAccount, type PointsAccount, type TradeHistoryItem } from "@/lib/points-account";

import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  CandlestickChart,
  ChevronRight,
  CircleHelp,
  Clock3,
  Crosshair,
  Database,
  LayoutDashboard,
  LoaderCircle,
  Play,
  Settings,
  ShieldCheck,
  TrendingUp,
  Upload,
  Wallet,
} from "lucide-react";

const menu = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Training", icon: CandlestickChart },
  { label: "Statistics", icon: BarChart3 },
  { label: "History", icon: Clock3 },
];

type ImportEvent = {
  type: "progress" | "month-completed" | "log" | "completed" | "done" | "error";
  instrument?: string;
  label?: string;
  current?: number;
  total?: number;
  month?: string;
  monthCurrent?: number;
  monthTotal?: number;
  completedUnits?: number;
  totalUnits?: number;
  message?: string;
  count?: number;
  sizeBytes?: number;
};

type MarketDataItem = {
  id: string;
  label: string;
  status: "ready" | "partial" | "missing" | "invalid" | "error";
  count: number;
  sizeBytes: number;
  modifiedAt: string | null;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Home() {
  const router = useRouter();
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState("Ready to import 2024–2025 historical data.");
  const [importProgress, setImportProgress] = useState(0);
  const [importResults, setImportResults] = useState<string[]>([]);
  const [importFailed, setImportFailed] = useState(false);
  const [marketData, setMarketData] = useState<MarketDataItem[]>([]);
  const [marketDataLoading, setMarketDataLoading] = useState(true);
  const [account, setAccount] = useState<PointsAccount>({ balance: 100, trades: [] });

  useEffect(() => {
    const refresh = () => setAccount(readPointsAccount());
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("urxo-points-updated", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("urxo-points-updated", refresh);
    };
  }, []);

  const wins = account.trades.filter((trade) => trade.result === "take-profit").length;
  const winRate = account.trades.length ? Math.round((wins / account.trades.length) * 100) : 0;
  const equityPoints = useMemo(() => [...account.trades].reverse().map((trade) => trade.balanceAfter), [account.trades]);

  function openTradeReview(trade: TradeHistoryItem) {
    const snapshot = {
      instrument: trade.instrument,
      timeframe: trade.timeframe,
      sessionTime: trade.sessionTime,
      currentReplayTime: trade.closeTime,
      marks: trade.marks,
      tradeResult: trade.result,
    };
    window.sessionStorage.setItem("urxo-trade-review", JSON.stringify(snapshot));
    router.push("/training?mode=review");
  }

  useEffect(() => {
    let active = true;

    async function refreshMarketData() {
      try {
        const response = await fetch("/api/market-data", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not inspect local market data.");
        const result = (await response.json()) as { markets?: MarketDataItem[] };
        if (active && Array.isArray(result.markets)) setMarketData(result.markets);
      } catch {
        if (active) setMarketData([]);
      } finally {
        if (active) setMarketDataLoading(false);
      }
    }

    void refreshMarketData();
    const interval = window.setInterval(refreshMarketData, importing ? 2000 : 60000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [importing]);

  async function importHistoricalData() {
    setImporting(true);
    setImportProgress(0);
    setImportResults([]);
    setImportFailed(false);
    setImportStatus("Preparing monthly historical download...");

    let receivedDoneEvent = false;
    const downloadController = new AbortController();

    const handleEvent = (rawEvent: string) => {
      const dataLine = rawEvent.split("\n").find((line) => line.startsWith("data: "));
      if (!dataLine) return;

      let data: ImportEvent;
      try {
        data = JSON.parse(dataLine.slice(6)) as ImportEvent;
      } catch {
        throw new Error("The download service sent an unreadable progress update.");
      }

      if (data.type === "progress") {
        const completed = data.completedUnits ?? 0;
        const total = data.totalUnits ?? 72;
        setImportProgress(Math.min(99, Math.round((completed / total) * 100)));
        setImportStatus(data.message ?? "Downloading historical candles...");
      } else if (data.type === "month-completed") {
        const completed = data.completedUnits ?? 0;
        const total = data.totalUnits ?? 72;
        setImportProgress(Math.min(99, Math.round((completed / total) * 100)));
        setImportStatus(
          `${data.label ?? "Market"} · ${data.month ?? "Month"} verified · ${completed}/${total} monthly files`,
        );
      } else if (data.type === "completed") {
        setImportResults((previous) => [
          ...previous,
          `✓ ${data.label}: ${Number(data.count ?? 0).toLocaleString()} candles · ${formatBytes(data.sizeBytes ?? 0)}`,
        ]);
      } else if (data.type === "done") {
        receivedDoneEvent = true;
        setImportProgress(100);
        setImportStatus(data.message ?? "Download complete.");
      } else if (data.type === "error") {
        throw new Error(data.message ?? "Historical data download failed.");
      }
    };

    try {
      const response = await fetch("/api/import-history", {
        method: "POST",
        signal: downloadController.signal,
      });
      if (!response.ok || !response.body) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error ?? "Could not start download.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const event of events) handleEvent(event);
      }

      buffer += decoder.decode();
      if (buffer.trim()) handleEvent(buffer);
      if (!receivedDoneEvent) {
        throw new Error("The connection closed before the download was verified. Check the dataset status and try again.");
      }
    } catch (error) {
      downloadController.abort();
      setImportFailed(true);
      setImportStatus(error instanceof Error ? error.message : "Historical data download failed.");
    } finally {
      setImporting(false);
      try {
        const response = await fetch("/api/market-data", { cache: "no-store" });
        const result = (await response.json()) as { markets?: MarketDataItem[] };
        if (response.ok && Array.isArray(result.markets)) setMarketData(result.markets);
      } catch {
        // The periodic status refresh will retry.
      }
    }
  }

  return (
    <main className="urxo-shell min-h-screen">
      <aside className="urxo-sidebar fixed left-0 top-0 hidden h-screen w-[252px] border-r p-6 lg:flex lg:flex-col">
        <div className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-black">
            <Activity size={23} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-[0.18em]">URXO</h1>
            <p className="text-[10px] tracking-[0.2em] text-zinc-500">TRADING LAB</p>
          </div>
        </div>

        <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-600">
          Workspace
        </p>

        <nav className="space-y-2">
          {menu.map((item) => {
            const href = item.label === "Dashboard"
              ? "/"
              : item.label === "Training"
                ? "/training"
                : item.label === "Statistics"
                  ? "/statistics"
                  : "/history";
            return (
    <main className="urxo-shell min-h-screen">
      <aside className="urxo-sidebar fixed inset-y-0 left-0 z-40 hidden w-[252px] border-r p-6 lg:flex lg:flex-col">
        <Link href="/" className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b8f28b] text-[#172319]">
            <CandlestickChart size={23} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-[0.18em]">URXO</h1>
            <p className="text-[10px] tracking-[0.2em] text-zinc-500">TRADING LAB</p>
          </div>
        </Link>

        <p className="urxo-eyebrow mb-4">Рабочее пространство</p>
        <nav className="space-y-2" aria-label="Основная навигация">
          {menu.map((item) => {
            const href = item.label === "Dashboard" ? "/" : item.label === "Training" ? "/training" : item.label === "Statistics" ? "/statistics" : "/history";
            const label = item.label === "Dashboard" ? "Обзор" : item.label === "Training" ? "Тренировка" : item.label === "Statistics" ? "Статистика" : "История";
            return (
              <Link key={item.label} href={href} aria-current={item.active ? "page" : undefined}
                className={item.active ? "urxo-nav-active flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium" : "flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-zinc-500 transition hover:bg-white/[0.05] hover:text-white"}>
                <item.icon size={18} />{label}
                {item.active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#b8f28b]" />}
              </Link>
            );
          })}
        </nav>

        <div className="mt-10">
          <p className="urxo-eyebrow mb-4">Система</p>
          <div className="space-y-4 text-sm text-zinc-500">
            <a href="#market-data" className="flex items-center gap-3 transition hover:text-white"><Database size={18} />Рыночные данные</a>
            <Link href="/settings" className="flex items-center gap-3 transition hover:text-white"><Settings size={18} />Настройки</Link>
            <Link href="/help" className="flex items-center gap-3 transition hover:text-white"><CircleHelp size={18} />Помощь</Link>
          </div>
        </div>

        <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck size={17} className="text-[#b8f28b]" />
            <span className="text-xs font-medium">Режим симуляции</span>
          </div>
          <p className="text-[11px] leading-5 text-zinc-500">Торговая практика на исторических данных — без риска реальными деньгами.</p>
          <div className="mt-3 flex items-center gap-2 text-[10px] text-zinc-300">
            <span className="h-1.5 w-1.5 rounded-full bg-[#b8f28b]" />Симулятор готов
          </div>
        </div>
      </aside>

      <section className="min-h-screen lg:ml-[252px]">
        <header className="urxo-topbar sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b px-5 md:px-10">
          <div>
            <p className="text-xs text-zinc-500">URXO <span className="mx-1 text-zinc-700">/</span> Рабочее пространство</p>
            <h2 className="mt-1 text-lg font-semibold">Обзор</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-500 sm:block">БЕСПЛАТНЫЙ ДОСТУП</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#b8f28b]/25 bg-[#b8f28b]/10 text-sm font-semibold text-[#b8f28b]">UX</div>
          </div>
        </header>

        <nav className="urxo-mobile-nav lg:hidden" aria-label="Основная навигация">
          <Link href="/" aria-current="page">Обзор</Link>
          <Link href="/training">Тренировка</Link>
          <Link href="/statistics">Статистика</Link>
          <Link href="/history">История</Link>
          <Link href="/settings">Настройки</Link>
          <Link href="/help">Помощь</Link>
        </nav>

        <div id="dashboard" className="mx-auto max-w-[1400px] space-y-8 p-5 md:p-9 xl:p-10">
          <section className="grid gap-8 xl:grid-cols-[1.2fr_.8fr] xl:items-end">
            <div>
              <p className="urxo-eyebrow mb-3">Торговая лаборатория</p>
              <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.055em] md:text-5xl">
                Учись читать рынок. <span className="text-[#b8f28b]">Торгуй осознанно.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-zinc-400 md:text-base">
                URXO — тренажёр торговли на исторических рыночных данных. Проверяй идеи, практикуй входы и управление риском, разбирай результаты — без риска реальными деньгами.
              </p>
              <Link href="/training" className="urxo-accent mt-7 inline-flex items-center gap-3 rounded-xl px-6 py-3.5 text-sm font-semibold transition">
                <Play size={16} fill="currentColor" />Начать тренировку<ChevronRight size={17} />
              </Link>
            </div>
            <div className="urxo-hero hidden min-h-[220px] items-end p-7 md:flex">
              <div className="relative z-10 max-w-sm">
                <p className="urxo-eyebrow mb-3">Исторический рынок</p>
                <p className="text-2xl font-semibold leading-tight tracking-tight">Твой опыт начинается с каждого решения.</p>
                <p className="mt-3 text-xs leading-5 text-zinc-400">Выбирай инструмент, анализируй график и оттачивай собственную стратегию.</p>
              </div>
            </div>
          </section>

          <section aria-label="Торговая статистика">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Твоя статистика</h2>
              <span className="text-xs text-zinc-600">За всё время</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Всего сделок", value: String(account.trades.length), icon: Activity, note: "Завершённые сделки" },
                { label: "Прибыльных сделок", value: account.trades.length ? String(wins) : "—", icon: TrendingUp, note: "Закрыты по тейк-профиту" },
                { label: "Процент побед", value: account.trades.length ? winRate + "%" : "—", icon: Crosshair, note: "Доля прибыльных сделок" },
                { label: "Баланс очков", value: account.balance.toLocaleString("ru-RU"), icon: Wallet, note: "Текущий счёт симулятора" },
              ].map((stat) => (
                <div key={stat.label} className="urxo-stat-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-500">{stat.label}</span>
                    <stat.icon size={18} className="text-[#b8f28b]" />
                  </div>
                  <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums">{stat.value}</p>
                  <p className="mt-2 text-[11px] text-zinc-600">{stat.note}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid items-start gap-5 xl:grid-cols-[1.15fr_.85fr]">
            <div className="urxo-panel overflow-hidden p-6 md:p-8">
              <p className="urxo-eyebrow">Практика без риска</p>
              <h2 className="mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-[-0.04em]">Проверь свою стратегию на реальном движении рынка.</h2>
              <p className="mt-4 max-w-lg text-sm leading-6 text-zinc-400">Запускай историческую сессию, принимай торговые решения и анализируй результат. Все сделки сохраняются в твоей статистике.</p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link href="/training" className="urxo-accent inline-flex items-center gap-3 rounded-xl px-5 py-3 text-sm font-semibold">
                  <Play size={16} fill="currentColor" />Перейти к графику<ChevronRight size={16} />
                </Link>
                <Link href="/statistics" className="text-sm text-zinc-400 transition hover:text-white">Моя статистика <span aria-hidden="true">→</span></Link>
              </div>
            </div>

            <div id="market-data" className="urxo-panel p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-[#b8f28b]/10 p-3 text-[#b8f28b]"><Database size={20} /></div>
                <div>
                  <h2 className="text-sm font-semibold">Исторические данные</h2>
                  <p className="mt-1 text-xs text-zinc-500">Локальный набор котировок · таймфрейм M1</p>
                </div>
              </div>
              <div className="urxo-panel-soft mt-5 rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">2024–2025</p>
                    <p className="mt-1 text-xs text-zinc-500">EUR/USD · Золото · NAS100</p>
                  </div>
                  <span className="rounded-md border border-white/10 px-2.5 py-1 text-[10px] tracking-wider text-zinc-400">DUKASCOPY</span>
                </div>
                <button onClick={importHistoricalData} disabled={importing} className="urxo-accent mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50">
                  {importing ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}
                  {importing ? "Загрузка данных…" : "Загрузить котировки"}
                </button>
                {(importing || importProgress > 0) && (
                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-[#b8f28b] transition-all" style={{ width: importProgress + "%" }} />
                  </div>
                )}
                <p className={importFailed ? "mt-3 flex items-start gap-2 break-words text-xs leading-5 text-red-300" : "mt-3 flex items-start gap-2 break-words text-xs leading-5 text-zinc-500"}>
                  {importFailed && <AlertCircle size={14} className="mt-0.5 shrink-0" />}{importStatus}
                </p>
                <div className="mt-5 border-t border-white/10 pt-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">Состояние наборов</p>
                    <span className="text-[10px] text-zinc-500">{marketDataLoading ? "Проверяем…" : marketData.filter((item) => item.status === "ready").length + " из 3 готовы"}</span>
                  </div>
                  <div className="space-y-3">
                    {marketData.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-zinc-300">{item.label}</p>
                          <p className="mt-1 text-[10px] text-zinc-600">{item.count.toLocaleString("ru-RU")} свечей · {formatBytes(item.sizeBytes)}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 text-[10px]">
                          {item.status === "ready" ? <CheckCircle2 size={13} className="text-[#b8f28b]" /> : item.status === "partial" || item.status === "invalid" || item.status === "error" ? <AlertCircle size={13} className={item.status === "partial" ? "text-amber-300" : "text-red-300"} /> : <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />}
                          <span className={item.status === "ready" ? "text-[#b8f28b]" : item.status === "partial" ? "text-amber-300" : item.status === "error" || item.status === "invalid" ? "text-red-300" : "text-zinc-500"}>
                            {item.status === "ready" ? "Готово" : item.status === "partial" ? "Частично" : item.status === "invalid" ? "Повреждён" : item.status === "error" ? "Ошибка чтения" : "Не загружен"}
                          </span>
                        </div>
                      </div>
                    ))}
                    {marketDataLoading && marketData.length === 0 && <p className="text-xs text-zinc-500">Получаем сведения о локальных данных…</p>}
                    {!marketDataLoading && marketData.length === 0 && <p className="text-xs leading-5 text-zinc-500">Пока не удалось получить статус данных. Попробуй обновить страницу.</p>}
                  </div>
                </div>
                {importResults.length > 0 && <div className="mt-4 space-y-1 border-t border-white/10 pt-3">{importResults.map((result, index) => <p key={index} className="text-[11px] text-zinc-500">{result}</p>)}</div>}
              </div>
              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="text-zinc-500">Формат данных</span>
                <span className="rounded-md bg-white/5 px-2.5 py-1 text-zinc-400">CSV · M1</span>
              </div>
            </div>
          </section>

          <section className="urxo-panel p-6 md:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="urxo-eyebrow">Параметры симулятора</p>
                <h2 className="mt-2 text-base font-semibold">Торговая среда</h2>
              </div>
              <span className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-zinc-500">РЕЖИМ ОБУЧЕНИЯ</span>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                { label: "Рынки", value: "Forex · Золото · Индексы", detail: "Основные торговые инструменты" },
                { label: "Таймфреймы", value: "D1 · H4 · H1", detail: "Анализ старших периодов" },
                { label: "Счёт", value: "100 стартовых очков", detail: "Виртуальный баланс" },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-xs text-zinc-500">{item.label}</p>
                  <p className="mt-2 text-sm font-medium text-zinc-200">{item.value}</p>
                  <p className="mt-1 text-[11px] text-zinc-600">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <footer className="flex flex-wrap justify-between gap-3 border-t border-white/[0.08] pt-6 text-[10px] tracking-wide text-zinc-600">
            <span>URXO TRADING LAB · ТРЕЙДИНГ-ТРЕНАЖЁР</span>
            <span>ВЕРСИЯ 0.1.0 · ТОЛЬКО СИМУЛЯЦИЯ</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
