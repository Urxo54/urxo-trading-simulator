import Link from "next/link";
import { BookOpen, CandlestickChart, ChartNoAxesCombined, CircleHelp, Database, Palette, ShieldCheck, Wallet } from "lucide-react";
import UrxoPageShell from "@/components/urxo-page-shell";

const topics=[
  {id:"start",title:"С чего начать",Icon:BookOpen,body:"Открой раздел «Тренировка», выбери инструмент и таймфрейм. Дождись загрузки исторических свечей и начни исследовать график. В режиме воспроизведения будущие свечи скрыты — рынок раскрывается постепенно."},
  {id:"chart",title:"График и инструменты",Icon:CandlestickChart,body:"Перетаскивай график для перемещения по истории, используй колесо мыши и кнопки масштаба. На панели доступны курсор, линия, прямоугольник и текстовая заметка. Undo отменяет последнее действие, Clear удаляет пометки."},
  {id:"orders",title:"Ордера и управление позицией",Icon:ChartNoAxesCombined,body:"BUY MKT и SELL MKT открывают рыночную позицию. BUY LIMIT и SELL LIMIT создают отложенный ордер, уровень которого можно перемещать. Инструменты Long и Short позволяют выставлять вход, Take Profit и Stop Loss прямо на графике. Сделка закрывается при первом касании TP или SL исторической ценой."},
  {id:"points",title:"Очки и статистика",Icon:Wallet,body:"Стартовый баланс — 100 очков. Результат начисляется или списывается при закрытии сделки. В разделе «Статистика» доступны баланс, чистый результат, процент побед, просадка и кривая баланса. Подробные записи находятся в «Истории»."},
  {id:"data",title:"Исторические данные",Icon:Database,body:"Для графиков используются исторические данные Dukascopy. На главной странице в блоке «Исторические данные» можно проверить состояние локальных наборов и запустить загрузку. Для полноценной тренировки нужный набор должен быть доступен."},
  {id:"theme",title:"Внешний вид",Icon:Palette,body:"В разделе «Настройки» можно переключать светлую и тёмную темы. Выбор сохраняется в браузере на текущем устройстве."},
];
export default function HelpPage(){
 return <UrxoPageShell active="/help" title="Центр помощи" eyebrow="Поддержка и обучение">
  <section><p className="urxo-eyebrow mb-3">База знаний URXO</p><h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Разберись в инструментах.</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Короткие инструкции по работе с тренажёром, торговыми ордерами, очками и настройками.</p></section>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{topics.map(({id,title,Icon},i)=><a key={id} href={"#"+id} className="urxo-panel flex items-center gap-3 p-4 transition hover:border-[#b8f28b]/30"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b8f28b]/10 text-[#b8f28b]"><Icon size={19}/></span><span><b className="block text-sm">{title}</b><small className="mt-1 block text-[11px] text-zinc-500">Раздел {i+1}</small></span></a>)}</div>
  <section className="urxo-panel divide-y divide-white/[0.08] px-5 md:px-7">{topics.map(({id,title,body,Icon})=><article id={id} key={id} className="scroll-mt-28 py-6 first:pt-7 last:pb-7"><div className="mb-3 flex items-center gap-3"><Icon size={19} className="text-[#b8f28b]"/><h3 className="font-semibold">{title}</h3></div><p className="max-w-4xl text-sm leading-7 text-zinc-400">{body}</p></article>)}</section>
  <section className="urxo-panel flex flex-wrap items-center justify-between gap-4 p-6"><div><p className="font-semibold">Готов применить знания?</p><p className="mt-1 text-sm text-zinc-500">Переходи к графику и отрабатывай торговые решения.</p></div><Link href="/training" className="urxo-accent rounded-xl px-5 py-3 text-sm font-semibold">Открыть тренажёр</Link></section>
 </UrxoPageShell>
}
