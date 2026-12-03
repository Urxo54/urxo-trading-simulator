"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readPointsAccount, type PointsAccount } from "@/lib/points-account";
import {
  Activity, AlertCircle, BarChart3, CheckCircle2, CandlestickChart, ChevronDown,
  ChevronRight, CircleHelp, Clock3, Database, Home, LayoutGrid, LoaderCircle,
  Play, Settings, ShieldCheck, TrendingUp, Upload, Wallet, Search, Bell,
} from "lucide-react";

const menu = [
  { label: "Обзор", href: "/", icon: Home, active: true },
  { label: "Тренировка", href: "/training", icon: CandlestickChart },
  { label: "Статистика", href: "/statistics", icon: BarChart3 },
  { label: "История", href: "/history", icon: Clock3 },
  { label: "Настройки", href: "/settings", icon: Settings },
];

type ImportEvent = {
  type: "progress" | "month-completed" | "log" | "completed" | "done" | "error";
  instrument?: string; label?: string; current?: number; total?: number;
  month?: string; monthCurrent?: number; monthTotal?: number;
  completedUnits?: number; totalUnits?: number; message?: string;
  count?: number; sizeBytes?: number;
};
type MarketDataItem = {
  id: string; label: string;
  status: "ready" | "partial" | "missing" | "invalid" | "error";
  count: number; sizeBytes: number; modifiedAt: string | null;
};
function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Home() {
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState("Готово к загрузке исторических данных 2024–2025.");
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
    return () => { active = false; window.clearInterval(interval); };
  }, [importing]);

  async function importHistoricalData() {
    setImporting(true); setImportProgress(0); setImportResults([]);
    setImportFailed(false); setImportStatus("Подготовка загрузки исторических данных…");
    let receivedDoneEvent = false;
    const downloadController = new AbortController();
    const handleEvent = (rawEvent: string) => {
      const dataLine = rawEvent.split("\n").find((line) => line.startsWith("data: "));
      if (!dataLine) return;
      let data: ImportEvent;
      try { data = JSON.parse(dataLine.slice(6)) as ImportEvent; }
      catch { throw new Error("Сервис загрузки отправил некорректное обновление."); }
      if (data.type === "progress") {
        const completed = data.completedUnits ?? 0;
        setImportProgress(Math.min(99, Math.round((completed / (data.totalUnits ?? 72)) * 100)));
        setImportStatus(data.message ?? "Загружаем исторические свечи…");
      } else if (data.type === "month-completed") {
        const completed = data.completedUnits ?? 0;
        setImportProgress(Math.min(99, Math.round((completed / (data.totalUnits ?? 72)) * 100)));
        setImportStatus(`${data.label ?? "Рынок"} · ${data.month ?? "Месяц"} проверен · ${completed}/${data.totalUnits ?? 72}`);
      } else if (data.type === "completed") {
        setImportResults((previous) => [...previous, `✓ ${data.label}: ${Number(data.count ?? 0).toLocaleString()} свечей · ${formatBytes(data.sizeBytes ?? 0)}`]);
      } else if (data.type === "done") {
        receivedDoneEvent = true; setImportProgress(100);
        setImportStatus(data.message ?? "Загрузка завершена.");
      } else if (data.type === "error") throw new Error(data.message ?? "Не удалось загрузить исторические данные.");
    };
    try {
      const response = await fetch("/api/import-history", { method: "POST", signal: downloadController.signal });
      if (!response.ok || !response.body) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error ?? "Не удалось начать загрузку.");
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
      if (!receivedDoneEvent) throw new Error("Соединение завершилось до подтверждения загрузки. Проверь данные и попробуй снова.");
    } catch (error) {
      downloadController.abort(); setImportFailed(true);
      setImportStatus(error instanceof Error ? error.message : "Не удалось загрузить данные.");
    } finally {
      setImporting(false);
      try {
        const response = await fetch("/api/market-data", { cache: "no-store" });
        const result = (await response.json()) as { markets?: MarketDataItem[] };
        if (response.ok && Array.isArray(result.markets)) setMarketData(result.markets);
      } catch { /* periodic refresh will retry */ }
    }
  }

  const readyCount = marketData.filter((item) => item.status === "ready").length;

  return (
    <main className="urxo-terminal min-h-screen">
      <aside className="urxo-rail">
        <Link href="/" className="urxo-mark" aria-label="URXO"><CandlestickChart size={23} /></Link>
        <nav className="urxo-rail-nav" aria-label="Основная навигация">
          {menu.map((item) => (
            <Link key={item.href} href={item.href} title={item.label} aria-label={item.label}
              aria-current={item.active ? "page" : undefined}
              className={item.active ? "urxo-rail-link is-active" : "urxo-rail-link"}>
              <item.icon size={19} />
            </Link>
          ))}
        </nav>
        <div className="urxo-rail-bottom">
          <Link href="/help" className="urxo-rail-link" title="Помощь"><CircleHelp size={19} /></Link>
          <div className="urxo-avatar">U</div>
        </div>
      </aside>

      <section className="urxo-terminal-main">
        <header className="urxo-terminal-header">
          <div className="urxo-header-brand">
            <span className="urxo-brand-dot"><CandlestickChart size={19} /></span>
            <span>URXO <small>TRADING</small></span>
          </div>
          <div className="urxo-search"><Search size={16} /><span>Поиск инструментов и разделов</span><kbd>⌘ K</kbd></div>
          <div className="urxo-header-actions">
            <span className="urxo-market-status"><i />Симулятор активен</span>
            <button className="urxo-icon-button" aria-label="Уведомления"><Bell size={18} /></button>
            <div className="urxo-profile"><span className="urxo-avatar">U</span><span><b>Мой аккаунт</b><small>Демо-счёт</small></span><ChevronDown size={15} /></div>
          </div>
        </header>

        <div className="urxo-terminal-content">
          <div className="urxo-page-heading">
            <div><p className="urxo-overline">РАБОЧЕЕ ПРОСТРАНСТВО / ОБЗОР</p><h1>Торговый терминал</h1></div>
            <Link href="/training" className="urxo-primary-button"><Play size={15} fill="currentColor" />Открыть тренировку<ChevronRight size={16} /></Link>
          </div>

          <div className="urxo-terminal-grid">
            <section className="urxo-market-card">
              <div className="urxo-card-heading">
                <div className="urxo-instrument">
                  <span className="urxo-instrument-icon"><CandlestickChart size={20} /></span>
                  <div><h2>Рыночная активность</h2><p>Обзор торгового тренажёра</p></div>
                </div>
                <Link href="/training" className="urxo-expand-link">Открыть график <ChevronRight size={15} /></Link>
              </div>

              <div className="urxo-chart-summary">
                <div><span>Виртуальный баланс</span><strong>{account.balance.toLocaleString("ru-RU")} <small>очков</small></strong><em className="urxo-positive">Ваш учебный счёт</em></div>
                <div className="urxo-summary-right"><span>Всего сделок</span><strong>{account.trades.length.toLocaleString("ru-RU")}</strong><em>За всё время</em></div>
              </div>

              <div className="urxo-chart-placeholder">
                <div className="urxo-chart-label"><span>ГРАФИК ТОРГОВОЙ СЕССИИ</span><span>Данные появятся в тренировке</span></div>
                <svg viewBox="0 0 900 330" preserveAspectRatio="none" role="img" aria-label="Декоративная сетка графика торговой сессии">
                  <defs><linearGradient id="urxoArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#c6ff32" stopOpacity=".19"/><stop offset="100%" stopColor="#c6ff32" stopOpacity="0"/></linearGradient></defs>
                  {[45,105,165,225,285].map((y) => <line key={y} x1="0" x2="900" y1={y} y2={y} stroke="rgba(210,225,190,.09)" strokeDasharray="4 7" />)}
                  {[90,210,330,450,570,690,810].map((x) => <line key={x} x1={x} x2={x} y1="18" y2="305" stroke="rgba(210,225,190,.055)" />)}
                  <path d="M0 235 C35 220 45 185 80 202 S130 235 165 185 S220 160 250 177 S305 128 340 145 S390 110 420 130 S470 190 505 164 S560 95 590 120 S635 160 670 135 S715 90 750 112 S800 155 830 125 S870 95 900 110 L900 305 L0 305Z" fill="url(#urxoArea)" />
                  <path d="M0 235 C35 220 45 185 80 202 S130 235 165 185 S220 160 250 177 S305 128 340 145 S390 110 420 130 S470 190 505 164 S560 95 590 120 S635 160 670 135 S715 90 750 112 S800 155 830 125 S870 95 900 110" fill="none" stroke="#c6ff32" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
                  <path d="M0 250 C110 220 145 220 235 205 S360 175 450 182 S600 168 700 150 S820 148 900 135" fill="none" stroke="#e8e9df" strokeOpacity=".36" strokeWidth="1.2" strokeDasharray="5 6" vectorEffect="non-scaling-stroke" />
                </svg>
                <div className="urxo-chart-axis"><span>Начало сессии</span><span>Исторические котировки</span><span>Текущий момент</span></div>
                <div className="urxo-chart-note">Это визуальный макет. Реальные котировки и свечи отображаются в разделе «Тренировка».</div>
              </div>

              <div className="urxo-metric-strip">
                <div><span>Прибыльные сделки</span><b>{account.trades.length ? wins : "—"}</b></div>
                <div><span>Процент побед</span><b>{account.trades.length ? `${winRate}%` : "—"}</b></div>
                <div><span>Всего сделок</span><b>{account.trades.length}</b></div>
              </div>
            </section>

            <aside className="urxo-side-card">
              <div className="urxo-card-heading">
                <div className="urxo-instrument"><span className="urxo-instrument-icon pale"><Database size={19} /></span><div><h2>Рыночные данные</h2><p>Локальные исторические котировки</p></div></div>
                <span className="urxo-live-dot" />
              </div>
              <div className="urxo-data-total"><div><span>Готовые наборы</span><strong>{marketDataLoading ? "…" : `${readyCount} / 3`}</strong></div><div className="urxo-data-total-icon"><Database size={22} /></div></div>
              <div className="urxo-data-progress"><span style={{ width: `${Math.min(100, readyCount / 3 * 100)}%` }} /></div>
              <div className="urxo-data-list">
                {marketData.map((item) => (
                  <div className="urxo-data-row" key={item.id}>
                    <div className="urxo-data-row-main"><span className="urxo-data-symbol">{item.label.slice(0, 3).toUpperCase()}</span><div><b>{item.label}</b><small>{item.count.toLocaleString("ru-RU")} свечей · {formatBytes(item.sizeBytes)}</small></div></div>
                    <span className={`urxo-status status-${item.status}`}>{item.status === "ready" ? "Готово" : item.status === "partial" ? "Частично" : item.status === "invalid" ? "Повреждён" : item.status === "error" ? "Ошибка" : "Нет данных"}</span>
                  </div>
                ))}
                {marketDataLoading && marketData.length === 0 && <p className="urxo-empty-state">Проверяем локальные наборы…</p>}
                {!marketDataLoading && marketData.length === 0 && <p className="urxo-empty-state">Не удалось получить состояние наборов данных.</p>}
              </div>
              <button onClick={importHistoricalData} disabled={importing} className="urxo-upload-button">
                {importing ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}
                {importing ? "Загрузка котировок…" : "Загрузить котировки"}
              </button>
              {(importing || importProgress > 0) && <div className="urxo-import-progress"><span style={{ width: `${importProgress}%` }} /></div>}
              <p className={importFailed ? "urxo-import-message is-error" : "urxo-import-message"}>{importFailed && <AlertCircle size={13} />}{importStatus}</p>
              {importResults.length > 0 && <div className="urxo-import-results">{importResults.map((result, index) => <p key={index}>{result}</p>)}</div>}
              <div className="urxo-side-footer"><ShieldCheck size={15} />Только симуляция · без реальных средств</div>
            </aside>
          </div>

          <section className="urxo-bottom-grid">
            <div className="urxo-bottom-card"><div className="urxo-bottom-icon"><Activity size={18} /></div><div><span>Торговая активность</span><b>{account.trades.length} <small>сделок</small></b><p>Количество завершённых сделок</p></div></div>
            <div className="urxo-bottom-card"><div className="urxo-bottom-icon"><TrendingUp size={18} /></div><div><span>Результативность</span><b>{account.trades.length ? `${winRate}%` : "—"}</b><p>Доля сделок, закрытых по тейк-профиту</p></div></div>
            <div className="urxo-bottom-card"><div className="urxo-bottom-icon"><Wallet size={18} /></div><div><span>Баланс симулятора</span><b>{account.balance.toLocaleString("ru-RU")} <small>очков</small></b><p>Текущий виртуальный счёт</p></div></div>
          </section>

          <footer className="urxo-terminal-footer"><span>URXO TRADING LAB</span><span>УЧЕБНЫЙ ТОРГОВЫЙ ТЕРМИНАЛ · 2026</span></footer>
        </div>
      </section>
    </main>
  );
}
