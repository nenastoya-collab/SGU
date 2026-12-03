import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { updateItem, useAppData, type DatedEntry } from "@/lib/store";
import { todayISO, addDays, relLabel, daysUntil, parseRuDate } from "@/lib/dates";
import { findNextClass } from "@/lib/schedule";
import { DateBadge, Sheet } from "./Bits";
import { DatePicker } from "./DatePicker";
import { LinkedText } from "./LinkedText";
import { ItemSheet } from "./ItemSheet";
export function QuickTask({ entry: e, onOpenSubject }: { entry: DatedEntry; onOpenSubject: (id: string) => void }) {
  const d = useAppData();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [calendar, setCalendar] = useState(false);
  const [error, setError] = useState(false);
  const [dateText, setDateText] = useState("");
  const parsed = dateText.trim() ? parseRuDate(dateText.trim().replace(/^[а-я]{2},\s*/u, "").replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3.$2.$1")) : undefined;
  const [choice, setChoice] = useState("");
  const selectDate = (date: string | undefined, label: string) => {
    setDateText(date ?? ""); setChoice(label); setError(false); setCalendar(false);
  };
  const confirm = () => {
    if (parsed === null) return;
    updateItem(e.subjectId, e.item.id, { date: parsed }); setOpen(false);
  };
  const selectedStyle = (label: string) => choice === label ? { background: "var(--accent)", color: "var(--on-accent)" } : undefined;
  const n = e.item.date ? daysUntil(e.item.date) : 99;
  return <div className="hairline-b flex items-start gap-2 px-3 py-3">
    <button type="button" className="w-10 h-10 shrink-0 flex items-center justify-center" aria-label="Отметить выполненным" onClick={() => setCompleteOpen(true)}><span className="w-6 h-6 rounded-full border-2" style={{borderColor:"var(--ink-3)"}} /></button>
    <div className="flex-1 min-w-0 break-words whitespace-pre-wrap"><div className="relative"><button type="button" className="absolute inset-0 w-full cursor-pointer rounded focus-visible:outline focus-visible:outline-2" aria-label={`Изменить задачу: ${e.item.title}`} onClick={() => setEditOpen(true)} /><span className="pointer-events-none relative [&_a]:pointer-events-auto"><LinkedText text={e.item.title}/></span></div>{e.item.details && <div className="text-[13px]" style={{color:"var(--ink-3)"}}><LinkedText text={e.item.details}/></div>}<button type="button" className="block text-[13px] text-left" style={{color:"var(--ink-3)"}} onClick={() => onOpenSubject(e.subjectId)}>{e.subjectName}</button></div>
    <button type="button" className="shrink-0 min-h-10" aria-label="Перенести срок" onClick={() => {setCalendar(false);setError(false);setChoice("");setDateText(e.item.date ?? "");setOpen(true);}}><DateBadge label={e.item.date ? relLabel(e.item.date) : "Без даты"} urgent={n<0?"over":n<=2?"soon":"ok"}/></button>
    {editOpen && <ItemSheet open={editOpen} onClose={() => setEditOpen(false)} subjectId={e.subjectId} editing={e.item} editingSubjectId={e.subjectId} />}
    <Sheet open={completeOpen} onClose={() => setCompleteOpen(false)} title="Задача выполнена?">
      <p className="break-words whitespace-pre-wrap">{e.item.title}</p>
      <p className="text-sm mt-1" style={{color:"var(--ink-3)"}}>{e.subjectName}</p>
      <div className="flex gap-2 mt-4"><button type="button" className="chip flex-1" onClick={() => setCompleteOpen(false)}>Отмена</button><button type="button" className="btn-primary flex-1" onClick={() => {setCompleteOpen(false); updateItem(e.subjectId, e.item.id, {done:true});}}>Выполнено</button></div>
    </Sheet>
    <Sheet open={open} onClose={() => setOpen(false)} title="Перенести срок"><div className="flex flex-col gap-3"><button className="chip" style={selectedStyle("today")} onClick={() => selectDate(todayISO(), "today")}>Сегодня</button><button className="chip" style={selectedStyle("tomorrow")} onClick={() => selectDate(addDays(todayISO(),1), "tomorrow")}>Завтра</button><button className="chip" style={selectedStyle("next")} onClick={() => {const now=new Date();const next=findNextClass(d,e.subjectName,todayISO(),183,now.getHours()*60+now.getMinutes()); if(next) selectDate(next.date, "next"); else setError(true);}}>К ближайшей паре</button>{error && <p>Ближайшая пара не найдена.</p>}<div className="flex items-center gap-2"><input className="field flex-1 min-w-0" aria-label="Срок выполнения" placeholder="завтра, 20.11…" value={dateText} onChange={ev => {setDateText(ev.target.value);setChoice("");setError(false);}} onKeyDown={ev => { if (ev.key === "Enter") { ev.preventDefault(); ev.currentTarget.blur(); } }} enterKeyHint="done" /><button type="button" aria-label="Открыть календарь" aria-expanded={calendar} className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl" style={{background: calendar ? "var(--accent)" : "var(--surface-2)", color: calendar ? "var(--on-accent)" : "var(--accent)"}} onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); setCalendar(!calendar); }}><CalendarDays size={22}/></button></div>{calendar && <DatePicker initialDate={parsed ?? e.item.date} onPick={date => selectDate(date, "calendar")}/>}{parsed === null && <p style={{color:"var(--danger)"}}>Проверьте дату.</p>}<button className="chip" style={selectedStyle("none")} onClick={() => selectDate(undefined, "none")}>Без даты</button><div className="flex gap-2"><button type="button" className="chip flex-1" onClick={() => setOpen(false)}>Отмена</button><button type="button" className="btn-primary flex-1" disabled={parsed === null} onClick={confirm}>Подтвердить</button></div></div></Sheet>
  </div>;
}
