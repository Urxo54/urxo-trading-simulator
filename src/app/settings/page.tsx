"use client";

import { useState } from "react";
import { Monitor, Download, LoaderCircle, ExternalLink } from "lucide-react";
import UrxoPageShell from "@/components/urxo-page-shell";
import { applyTheme } from "@/components/theme-provider";

export default function SettingsPage() {
  const [importKey, setImportKey] = useState("");
  const [importState, setImportState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [importMessage, setImportMessage] = useState("");
  const [workflowUrl, setWorkflowUrl] = useState("");

  async function startHistoricalImport() {
    if (!importKey.trim() || importState === "loading") return;
    setImportState("loading");
    setImportMessage("");
    setWorkflowUrl("");
    try {
      const response = await fetch("/api/admin/import-historical-2018-2023", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: importKey }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Не удалось запустить загрузку.");
      setImportState("success");
      setImportMessage(result.message || "Загрузка запущена.");
      setWorkflowUrl(result.workflowUrl || "");
    } catch (error) {
      setImportState("error");
      setImportMessage(error instanceof Error ? error.message : "Ошибка запуска загрузки.");
    }
  }

  return (
    <UrxoPageShell active="/settings" title="Настройки">
      <section className="urxo-settings-intro">
        <p className="urxo-eyebrow mb-3">Персонализация</p>
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Рабочее пространство под тебя.</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Настрой внешний вид тренажёра. Выбор сохраняется на этом устройстве и применяется ко всем разделам.</p>
      </section>

      <section className="urxo-panel urxo-settings-panel max-w-4xl p-6 md:p-8">
        <div className="flex items-start gap-3">
          <div className="urxo-settings-icon rounded p-3"><Monitor size={20} /></div>
          <div>
            <h3 className="font-semibold">Единая тема терминала</h3>
            <p className="mt-1 text-sm text-zinc-500">Тёмная графитовая палитра URXO применяется ко всем разделам интерфейса.</p>
          </div>
        </div>
        <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5">
          <span className="h-8 w-8 border border-[#1E232B] bg-[#0B0D10]" />
          <span className="h-8 w-8 border border-[#1E232B] bg-[#12151A]" />
          <span className="h-8 w-8 border border-[#1E232B] bg-[#F0F2F5]" />
          <span className="text-xs text-zinc-500">Canvas · Panel · Text</span>
        </div>
      </section>

      <section className="urxo-panel urxo-settings-panel max-w-4xl p-6 md:p-8">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[#d2ff24]/10 p-3 text-[#d2ff24]"><Download size={20} /></div>
          <div>
            <p className="urxo-eyebrow">Исторические котировки</p>
            <h3 className="mt-1 font-semibold">Загрузка данных за 2018–2023</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Запустит фоновую загрузку минутных свечей EUR/USD, XAU/USD и NAS100. Файлы будут сохранены в репозитории, а не в браузере или временной памяти Layero.</p>
          </div>
        </div>
        <div className="mt-6 max-w-xl">
          <label htmlFor="history-import-key" className="mb-2 block text-xs font-medium text-zinc-400">Ключ администратора</label>
          <input
            id="history-import-key"
            type="password"
            autoComplete="off"
            value={importKey}
            onChange={(event) => { setImportKey(event.target.value); setImportState("idle"); setImportMessage(""); }}
            placeholder="Введи ключ, заданный в Layero"
            className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition focus:border-[#d2ff24]/50"
          />
          <button
            type="button"
            onClick={startHistoricalImport}
            disabled={!importKey.trim() || importState === "loading"}
            className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#d2ff24] px-5 py-3 text-sm font-semibold text-black transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {importState === "loading" ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />}
            {importState === "loading" ? "Отправляем задачу…" : "Скачать 2018–2023"}
          </button>
          {importMessage && (
            <p role="status" className={`mt-4 text-sm ${importState === "error" ? "text-red-400" : "text-[#d2ff24]"}`}>
              {importMessage}
            </p>
          )}
          {workflowUrl && (
            <a href={workflowUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm text-[#d2ff24] underline underline-offset-4">
              Открыть статус загрузки на GitHub <ExternalLink size={14} />
            </a>
          )}
          <p className="mt-4 text-xs leading-5 text-zinc-500">Загрузка выполняется в GitHub Actions. После запуска задача продолжится на серверах GitHub, даже если закрыть страницу.</p>
        </div>
      </section>
    </UrxoPageShell>
  );
}
