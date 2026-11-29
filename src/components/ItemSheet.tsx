// Лист добавления / редактирования пункта (задание, доклад, экзамен…).
// Долгое нажатие бэкспейса подключается централизованно в Sheet (Bits.tsx).
import { useEffect, useMemo, useState, useRef, useLayoutEffect } from "react";
import { Trash2, CalendarDays } from "lucide-react";
import { Sheet } from "./Bits";
import { addItem, updateItem, deleteItem, useAppData } from "@/lib/store";
import { parseRuDate, formatShort, formatShortYear, todayISO } from "@/lib/dates";
import { DatePicker } from "@/components/DatePicker";
import { findNextClass, classesForDate } from "@/lib/schedule";
import { addDays } from "@/lib/dates";
import type { SubjectItem } from "@/types";

export function ItemSheet({
  open,
  onClose,
  subjectId,
  editing,
  editingSubjectId,
}: {
  open: boolean;
  onClose: () => void;
  /** Предмет по умолчанию для нового пункта (null — предложить выбор). */
  subjectId: string | null;
  /** Редактируемый пункт (null = создаём). */
  editing: SubjectItem | null;
  /** Предмет, которому принадлежит редактируемый пункт. */
  editingSubjectId: string | null;
}) {
  const d = useAppData();

  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [dateText, setDateText] = useState("");
  const [calOpen, setCalOpen] = useState(false);
  const [pickedSubject, setPickedSubject] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const titleRef = useRef<HTMLTextAreaElement>(null);
  const detailsRef = useRef<HTMLTextAreaElement>(null);
  const draftKey = `${/^\/SGU-test(?:\/|$)/i.test(location.pathname) ? "study-helper-test-draft" : "study-helper-draft"}:${editing?.id ?? subjectId ?? "quick"}`;
  const close = () => {
    try { localStorage.setItem(draftKey, JSON.stringify({ title, details, dateText, pickedSubject })); } catch { /* storage unavailable */ }
    onClose();
  };
  const clearDraft = () => { try { localStorage.removeItem(draftKey); } catch { /* storage unavailable */ } };
  useLayoutEffect(() => {
    if (!open) return;
    for (const el of [titleRef.current, detailsRef.current]) {
      if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; }
    }
  }, [open, title, details]);
  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setDetails(editing?.details ?? "");
      setDateText(editing?.date ? formatShortYear(editing.date) : "");
      setCalOpen(false);
      setPickedSubject(subjectId ?? editingSubjectId ?? null);
      setTried(false);
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) {
          const draft = JSON.parse(raw);
          if (typeof draft.title === "string") setTitle(draft.title);
          if (typeof draft.details === "string") setDetails(draft.details);
          if (typeof draft.dateText === "string") setDateText(draft.dateText);
          if (typeof draft.pickedSubject === "string") setPickedSubject(draft.pickedSubject);
        }
      } catch { /* ignore invalid draft */ }
    }
  }, [open, editing, subjectId, editingSubjectId, draftKey]);

  // Понимаем и «завтра», и формат вида «ср, 20 нояб.»
  const parsed = useMemo(() => {
    const t = dateText.trim();
    if (!t) return undefined; // даты нет — и не нужна
    const direct = parseRuDate(t);
    if (direct) return direct;
    const m = t.toLowerCase().match(/^[а-я]{2},\s*(.+)$/u);
    const viaShort = m ? parseRuDate(m[1]) : null;
    return viaShort ?? null; // null = не распознали
  }, [dateText]);

  const titleOk = title.trim().length > 0;
  const dateBad = dateText.trim().length > 0 && parsed === null;
  const targetSubject = editing ? editingSubjectId : subjectId ?? pickedSubject;
  const canSave = titleOk && !dateBad && d.subjects.some((s) => s.id === targetSubject);

  // Чип «к ближайшей паре»: ближайшая будущая пара этого предмета из расписания.
// Правило как у голоса: если сегодня первая пара предмета уже началась —
// ближайшей считается пара в СЛЕДУЮЩИЙ день, а не сегодняшняя.
// Намеренно БЕЗ useMemo: считаем на каждый рендер, чтобы время было свежим
// (лист может висеть открытым, пока пара уже началась).
const targetSubjectName = d.subjects.find((s) => s.id === targetSubject)?.name ?? null;
const getNearestClass = () => {
  if (!targetSubjectName) return null;
  const n = new Date();
  return findNextClass(d, targetSubjectName, todayISO(), 183, n.getHours() * 60 + n.getMinutes());
};
  const nearestClass = getNearestClass();

  // Дни, когда у выбранного предмета есть пары (для подсветки в календаре) — на полгода вперёд
  const subjectDays = useMemo(() => {
    if (!targetSubjectName) return undefined;
    const set = new Set<string>();
    const q = targetSubjectName.toLowerCase();
    for (let i = 0; i < 183; i++) {
      const iso = addDays(todayISO(), i);
      if (classesForDate(d, iso).some((c) => c.subject.toLowerCase() === q)) {
        set.add(iso);
      }
    }
    return set;
  }, [d, targetSubjectName]);

  const save = () => {
    setTried(true);
    if (!canSave || !targetSubject) return;
    const payload = {
      title: title.trim(),
      details: details.trim() || undefined,
      date: parsed || undefined,
    };
    if (editing && editingSubjectId) updateItem(editingSubjectId, editing.id, payload);
    else addItem(targetSubject, payload);
    clearDraft();
    onClose();
  };

  const remove = () => {
    if (!window.confirm("Удалить задачу?")) return;
    clearDraft();
    if (editing && editingSubjectId) deleteItem(editingSubjectId, editing.id);
    onClose();
  };

  return (
    <Sheet open={open} onClose={close} title={editing ? "Изменить задачу" : "Новая задача"}>
      <div className="flex flex-col gap-4">
        <div>
          <label htmlFor="item-title" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            Что нужно сделать
          </label>
          <textarea
            id="item-title"
            ref={titleRef}
            className="field min-h-[112px] resize-none"
            placeholder="Доклад, тест, экзамен…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            rows={4}
          />
          {tried && !titleOk && (
            <p className="mt-1 text-sm" style={{ color: "var(--danger)" }}>
              Напишите, что за пункт
            </p>
          )}
        </div>

        {!editing && !subjectId && (
          <div>
            <label htmlFor="item-subject" className="block mb-1.5 font-semibold">Предмет</label>
            <select id="item-subject" className="field w-full" value={pickedSubject ?? ""} onChange={(e) => setPickedSubject(e.target.value || null)}>
              <option value="">Выберите предмет</option>
              {d.subjects.filter(s => !s.archived || s.id === targetSubject).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {tried && !targetSubject && <p style={{ color: "var(--danger)" }}>Выберите предмет</p>}
          </div>
        )}

        <div>
          <label htmlFor="item-date" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            Дата <span style={{ color: "var(--ink-3)", fontWeight: 400 }}>(если есть)</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              id="item-date"
              className="field tnum flex-1"
              placeholder="завтра, пятница, 20.11…"
              value={dateText}
              onChange={(e) => setDateText(e.target.value)}
              inputMode="text"
              autoComplete="off"
            />
            <button
              type="button"
              aria-label="Открыть календарь"
              aria-expanded={calOpen}
              onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); setCalOpen((v) => !v); }}
              className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl cursor-pointer transition-transform active:scale-95"
              style={{
                background: calOpen ? "var(--accent)" : "var(--surface-2)",
                color: calOpen ? "var(--on-accent)" : "var(--accent)",
              }}
            >
              <CalendarDays size={22} />
            </button>
          </div>
          {calOpen && (
            <div className="mt-2.5">
              <DatePicker
                initialDate={parsed ?? undefined}
                highlight={subjectDays}
                onPick={(iso) => {
                  // День в прошлом — подставляем текст с годом, чтобы дата осталась точной
                  // (иначе «2 нояб.» без года понимается как ближайшее будущее и уезжает на +1 год).
                  setDateText(formatShortYear(iso));
                  setCalOpen(false);
                }}
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2 mt-2.5">
            {["сегодня", "завтра", "послезавтра"].map((w) => (
              <button key={w} type="button" className="chip tnum" onClick={() => setDateText(w)}>
                {w}
              </button>
            ))}
            {nearestClass && (
              <button
                type="button"
                className="chip tnum"
                onClick={() => { const next = getNearestClass(); if (next) setDateText(formatShortYear(next.date)); }}
              >
                к ближайшей паре
              </button>
            )}
            {(
              <button type="button" className="chip" onClick={() => setDateText("")}>
                без даты
              </button>
            )}
          </div>
          {dateText.trim() && (
            <p className="mt-2 text-[15px] tnum" style={{ color: parsed ? "var(--accent)" : "var(--danger)" }}>
              {parsed ? `→ ${formatShort(parsed)}` : "Не понимаю дату — попробуйте «20.11» или «пятница»"}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="item-details" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            Детали <span style={{ color: "var(--ink-3)", fontWeight: 400 }}>(требования, почта — необязательно)</span>
          </label>
          <textarea
            id="item-details"
            ref={detailsRef}
            className="field min-h-[96px] resize-none"
            placeholder="Например: отправить на почту преподавателю до вечера"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={3}
          />
        </div>

        <div className="flex gap-3 mt-2">
          {editing && (
            <button
              type="button"
              onClick={remove}
              aria-label="Удалить пункт"
              className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl cursor-pointer transition-transform active:scale-95"
              style={{ background: "var(--danger-soft)", color: "var(--danger)" }}
            >
              <Trash2 size={20} />
            </button>
          )}
          <button type="button" className="btn-primary flex-1" onClick={save}>
            {editing ? "Сохранить" : "Добавить"}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
