// Расписание: неделя по дням с учётом числителя/знаменателя, редактирование пар.
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useAppData, addScheduleEntry, updateScheduleEntry, deleteScheduleEntry, cancelOccurrence, endScheduleEntryFrom, setParityFlip } from "@/lib/store";
import { classesForWeek, mondayOf, addDaysISO, parityOf, parityLabel, rangeLabel } from "@/lib/schedule";
import { formatShort, formatLong, todayISO, parseRuDate, fromISO } from "@/lib/dates";
import { Sheet, SubjectDot, Empty } from "@/components/Bits";
import { DatePicker } from "@/components/DatePicker";
import { formatEntryTime, formatEntryDate, validEntryTime, completeEntryDate } from "@/lib/entryInput";
import { TIME_SLOTS, defaultEnd, entryDefaults } from "@/lib/entryDefaults";
import type { ScheduleEntry } from "@/types";

const DAY_NAMES = ["", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
export const DAY_SHORT = ["", "пн", "вт", "ср", "чт", "пт", "сб"];

export function Schedule({ onOpenSubject, addRequested, onAddHandled }: { onOpenSubject: (id: string) => void; addRequested?: boolean; onAddHandled?: () => void }) {
  const d = useAppData();
  const [weekOffset, setWeekOffset] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleEntry | null>(null);
  const [occurrenceDate, setOccurrenceDate] = useState<string | undefined>();
  const [presetDay, setPresetDay] = useState<number>(1);

  const monday = addDaysISO(mondayOf(todayISO()), weekOffset * 7);
  const week = useMemo(() => classesForWeek(d, monday), [d, monday]);
  const parity = parityOf(monday, d.settings.parityFlip);

  const openAdd = (day: number) => {
    setEditing(null);
    setPresetDay(day);
    setEditorOpen(true);
  };

  useEffect(() => { if (addRequested) { setEditing(null); setPresetDay(weekOffset === 0 ? new Date().getDay() || 1 : 1); setEditorOpen(true); onAddHandled?.(); } }, [addRequested, onAddHandled, weekOffset]);
  return (
    <div className="screen-enter">
      <header
        className="px-5 pt-6 pb-2"
        style={{ paddingTop: "calc(1.5rem + env(safe-area-inset-top))" }}
      >
        <h1 className="text-[32px] font-bold leading-tight tracking-tight" style={{ color: "var(--ink)" }}>
          Расписание
        </h1>
        <div className="mt-1 flex items-center gap-2">
          <p className="text-[15px] tnum" style={{ color: "var(--ink-3)" }}>
            {formatLong(monday)} — {formatLong(addDaysISO(monday, 5))} ·{" "}
            <span style={{ color: "var(--accent)", fontWeight: 600 }}>{parityLabel(parity)}</span>
          </p>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            aria-label="Предыдущая неделя"
            className="flex h-11 w-11 items-center justify-center rounded-full cursor-pointer"
            style={{ background: "var(--surface-2)", color: "var(--ink-2)" }}
            onClick={() => setWeekOffset((w) => w - 1)}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="chip flex-1 justify-center"
            data-active={weekOffset === 0}
            onClick={() => setWeekOffset(0)}
          >
            текущая неделя
          </button>
          <button
            type="button"
            aria-label="Следующая неделя"
            className="flex h-11 w-11 items-center justify-center rounded-full cursor-pointer"
            style={{ background: "var(--surface-2)", color: "var(--ink-2)" }}
            onClick={() => setWeekOffset((w) => w + 1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
        <button
          type="button"
          className="mt-2 flex items-center gap-1.5 text-[13px] cursor-pointer min-h-[32px]"
          style={{ color: "var(--ink-3)" }}
          onClick={() => setParityFlip(!d.settings.parityFlip)}
        >
          <RefreshCw size={13} />
          Чётность не совпадает? Нажмите, чтобы переключить
        </button>
      </header>

      <div className="px-4 mt-2 flex flex-col gap-5">
        {week.every((day) => day.classes.length === 0) && (
          <Empty
            icon={<CalendarRange size={44} strokeWidth={1.5} />}
            title="На этой неделе пар нет"
            hint="Добавьте пару кнопкой «+» у нужного дня"
          />
        )}
        {week.map((day) => (
          <section key={day.date} aria-label={`${day.dayLabel}, ${formatShort(day.date)}`}>
            <div className="px-1 mb-2 flex items-center justify-between">
              <h2 className="text-[15px] font-bold" style={{ color: day.date === todayISO() ? "var(--accent)" : "var(--ink)" }}>
                <span className="tnum">{day.dayLabel}, {formatShort(day.date).slice(4)}</span>
                {day.date === todayISO() && (
                  <span className="ml-2 text-[12px] font-semibold uppercase tracking-wide">сегодня</span>
                )}
              </h2>
              <button
                type="button"
                aria-label={`Добавить пару: ${DAY_NAMES[week.indexOf(day) + 1]}`}
                className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
                style={{ background: "var(--surface-2)", color: "var(--accent)" }}
                onClick={() => openAdd(week.indexOf(day) + 1)}
              >
                <Plus size={18} />
              </button>
            </div>
            {day.classes.length > 0 && (
              <div className="card px-4">
                {day.classes.map((c) => {
                  const entry = c.entryId ? d.schedule.find((e) => e.id === c.entryId) : undefined;
                  const subject = d.subjects.find((s) => s.name === c.subject);
                  return (
                    <div key={c.key} className="hairline-b flex items-center gap-3 py-3 min-h-[56px]">
                      <button
                        type="button"
                        aria-label={subject ? `Открыть предмет: ${c.subject}` : c.subject}
                        className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer"
                        onClick={() => subject && onOpenSubject(subject.id)}
                      >
                        <span className="tnum text-[13.5px] font-semibold w-[76px] shrink-0" style={{ color: "var(--ink-2)" }}>
                          {c.start}–{c.end}
                        </span>
                        <SubjectDot name={c.subject} />
                        <span className="flex-1 min-w-0">
                          <span className="block text-[15.5px] font-medium leading-snug" style={{ color: "var(--ink)" }}>
                            {c.subject}
                          </span>
                          <span className="block text-[12.5px] truncate" style={{ color: "var(--ink-3)" }}>
                            {[c.kind, c.room, c.teacher].filter(Boolean).join(" · ")}
                            {c.movedFrom && " · перенесена"}
                            {entry && rangeLabel(entry) && (
                              <span className="tnum"> · {rangeLabel(entry)}</span>
                            )}
                          </span>
                        </span>
                      </button>
                      {entry && (
                        <button
                          type="button"
                          aria-label={`Изменить пару: ${c.subject}`}
                          className="flex w-[44px] h-[44px] items-center justify-center cursor-pointer"
                          style={{ color: "var(--ink-3)" }}
                          onClick={() => {
                            setEditing(entry);
                            setOccurrenceDate(day.date);
                            setEditorOpen(true);
                          }}
                        >
                          <Pencil size={16} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>

      <EntryEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        editing={editing}
        occurrenceDate={editing ? occurrenceDate : undefined}
        presetDay={presetDay}
        presetDate={addDaysISO(monday, presetDay - 1)}
      />
    </div>
  );
}

// --- Лист редактирования пары ---

export function EntryEditor({
  open,
  onClose,
  editing,
  presetDay,
  presetDate,
  presetSubject,
  occurrenceDate,
}: {
  open: boolean;
  onClose: () => void;
  editing: ScheduleEntry | null;
  presetDay: number;
  presetDate: string;
  /** Предмет по умолчанию (например, при добавлении пары из окна предмета). */
  presetSubject?: string;
  occurrenceDate?: string;
}) {
  const d = useAppData();
  const [single, setSingle] = useState(false);
  const [day, setDay] = useState(presetDay);
  const [start, setStart] = useState("17:20");
  const [end, setEnd] = useState("18:40");
  const [subject, setSubject] = useState("");
  const [kind, setKind] = useState<"лекция" | "практика">("лекция");
  const [teacher, setTeacher] = useState("");
  const [room, setRoom] = useState("");
  const [weekType, setWeekType] = useState<ScheduleEntry["weekType"]>("both");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteScope, setDeleteScope] = useState<"one" | "future" | "all">("one");
  const [tried, setTried] = useState(false);
  const [calendar, setCalendar] = useState<"from" | "to" | null>(null);

  const toDisplay = (iso?: string) => {
    if (!iso) return "";
    const d = fromISO(iso);
    return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
  };

  useMemo(() => {
    if (open) {
      setSingle(!editing || Boolean(editing.from && editing.from === editing.to));
      setDay(editing?.day ?? presetDay);
      setStart(editing?.start ?? "17:20");
      setEnd(editing?.end ?? "18:40");
      setSubject(editing?.subject ?? presetSubject ?? "");
      setKind(editing?.kind ?? "лекция");
      const defaults = !editing && presetSubject ? entryDefaults(d, presetSubject, "лекция", presetDate) : null;
      setTeacher(editing ? editing.teacher ?? "" : defaults?.teacher ?? "");
      setRoom(editing ? editing.room ?? "" : defaults?.room ?? "");
      setWeekType(editing?.weekType ?? "both");
      setFromDate(toDisplay(editing ? editing.from : presetDate));
      setToDate(toDisplay(editing ? editing.to : presetDate));
      setTried(false);
      setConfirmDelete(false);
      setDeleteScope("one");
      setCalendar(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  // «01.09» без года parseRuDate переносит в будущее — для начала курса это
  // ломает диапазон «с 01.09 по 20.12». Если начало оказалось позже конца,
  // пробуем понять начало в текущем году.
  const toParsed = single ? (completeEntryDate(fromDate) ? parseRuDate(fromDate) : null) : (completeEntryDate(toDate) ? parseRuDate(toDate) : null);
  let fromParsed = completeEntryDate(fromDate) ? parseRuDate(fromDate) : null;
  if (fromParsed && toParsed && fromParsed > toParsed) {
    const thisYear = parseRuDate(`${fromDate.trim()} ${new Date().getFullYear()}`);
    if (thisYear && thisYear <= toParsed) fromParsed = thisYear;
  }
  const rangeBad =
    Boolean(fromDate.trim() && !fromParsed) ||
    Boolean(!single && toDate.trim() && !toParsed) || Boolean(single && !fromParsed) ||
    Boolean(fromParsed && toParsed && fromParsed > toParsed);

  const timeBad = !validEntryTime(start) || !validEntryTime(end) || start >= end;
  const dateDay = fromParsed && fromParsed === toParsed ? fromISO(fromParsed).getDay() : null;
  const dayBad = dateDay !== null && (dateDay === 0 || (!single && dateDay !== day));
  const ok = subject.trim().length > 0 && !timeBad && !rangeBad && !dayBad;

  const fillDetails = (name: string, type: ScheduleEntry["kind"]) => {
    const defaults = entryDefaults(d, name, type, fromParsed ?? presetDate);
    setTeacher(defaults.teacher);
    setRoom(defaults.room);
  };
  const changeStart = (value: string) => {
    setStart(value);
    setEnd(defaultEnd(value, single ? dateDay ?? day : day));
  };

  const save = () => {
    setTried(true);
    if (!ok) return;
    const payload = {
      day: single && dateDay !== null ? dateDay : day,
      start,
      end,
      subject: subject.trim(),
      kind,
      teacher: teacher.trim(),
      room: room.trim(),
      weekType: single ? "both" as const : weekType,
      from: fromParsed ?? undefined,
      to: toParsed ?? undefined,
    };
    if (editing) updateScheduleEntry(editing.id, payload);
    else addScheduleEntry(payload);
    onClose();
  };

  const selectedDate = occurrenceDate ?? (editing?.from && editing.from === editing.to ? editing.from : undefined);
  if (confirmDelete && editing) return (
    <Sheet open={open} onClose={() => setConfirmDelete(false)} title="Удалить пару?">
      <div className="flex flex-col gap-2">
        <div className="font-semibold">{editing.subject}</div>
        <div className="text-sm" style={{color: "var(--ink-3)"}}>{selectedDate ? formatShort(selectedDate) : DAY_NAMES[editing.day]}, {editing.start}</div>
        {selectedDate ? ([ ["one", "Только эту пару"], ["future", "Эту и все последующие пары"], ["all", "Убрать полностью, включая прошлые даты"] ] as const).map(([value, label]) => (
          <label key={value} className="flex items-center gap-3 min-h-[40px] text-[15px] leading-snug cursor-pointer">
            <input type="radio" name="delete-scope" checked={deleteScope === value} onChange={() => setDeleteScope(value)} className="w-5 h-5 shrink-0" style={{accentColor: "var(--ink)"}} />{label}
          </label>
        )) : <p className="text-sm">Удалить все повторения, включая прошлые даты? Для удаления отдельной пары откройте её в расписании.</p>}
        <div className="flex gap-2 mt-2 pt-3 hairline-t">
          <button type="button" className="flex-1 rounded-2xl min-h-[48px]" style={{background: "var(--surface-2)"}} onClick={() => setConfirmDelete(false)}>Отмена</button>
          <button type="button" className="flex-1 rounded-2xl min-h-[48px] font-semibold" style={{background: "var(--danger)", color: "white"}} onClick={() => {
            if (!selectedDate || deleteScope === "all") deleteScheduleEntry(editing.id);
            else if (deleteScope === "one") cancelOccurrence(editing.id, selectedDate);
            else endScheduleEntryFrom(editing.id, selectedDate);
            setConfirmDelete(false);
            onClose();
          }}>Удалить</button>
        </div>
      </div>
    </Sheet>
  );

  return (
    <Sheet open={open} onClose={onClose} title={editing ? "Изменить пару" : "Новая пара"}>
      <div className="flex flex-col gap-4">
        <div className="flex gap-2"><button className="chip" data-active={single} onClick={() => {setSingle(true); if (!fromDate) setFromDate(toDisplay(presetDate));}}>Разовая</button><button className="chip" data-active={!single} onClick={() => {setSingle(false); if (!editing) {setFromDate("");setToDate("");}}}>Регулярная</button></div>
        {!single && <>
        <div>
          <span className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            День недели
          </span>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6].map((wd) => (
              <button key={wd} type="button" className="chip" data-active={day === wd} onClick={() => setDay(wd)}>
                {DAY_SHORT[wd]}
              </button>
            ))}
          </div>
        </div>

        </>}
        <div className="flex gap-3">
          <div className="flex-1 min-w-0">
            <label htmlFor="se-start" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
              Начало
            </label>
            <input id="se-start" className="field tnum" inputMode="numeric" value={start} onChange={(e) => changeStart(formatEntryTime(e.target.value))} placeholder="17:20" />
          </div>
          <div className="flex-1 min-w-0">
            <label htmlFor="se-end" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
              Конец
            </label>
            <input id="se-end" className="field tnum" inputMode="numeric" value={end} onChange={(e) => setEnd(formatEntryTime(e.target.value))} placeholder="18:40" />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 -mt-2" aria-label="Быстрый выбор начала пары">
          {TIME_SLOTS.map(([time]) => <button key={time} type="button" className="chip tnum" data-active={start === time} onClick={() => changeStart(time)}>{time}</button>)}
        </div>
        {tried && timeBad && <p className="-mt-2 text-[13px]" style={{ color: "var(--danger)" }}>Введите корректное время: конец пары должен быть позже начала.</p>}
        <div>
          <label htmlFor="se-subject" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            Предмет
          </label>
          {d.subjects.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {d.subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="chip"
                  data-active={subject === s.name}
                  onClick={() => { if (subject !== s.name) { setSubject(s.name); fillDetails(s.name, kind); } }}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
          <input id="se-subject" className="field" value={subject} onChange={(e) => { setSubject(e.target.value); fillDetails(e.target.value, kind); }} placeholder="Выберите или введите новый предмет" />
          {tried && !subject.trim() && (
            <p className="mt-1 text-sm" style={{ color: "var(--danger)" }}>Укажите предмет</p>
          )}
        </div>

        <div>
          <span className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            Тип
          </span>
          <div className="flex gap-2">
            {(["лекция", "практика"] as const).map((k) => (
              <button key={k} type="button" className="chip" data-active={kind === k} onClick={() => { if (kind !== k) { setKind(k); fillDetails(subject, k); } }}>
                {k}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="se-teacher" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            Преподаватель <span style={{ color: "var(--ink-3)", fontWeight: 400 }}>(необязательно)</span>
          </label>
          <input id="se-teacher" className="field" value={teacher} onChange={(e) => setTeacher(e.target.value)} />
        </div>

        <div>
          <label htmlFor="se-room" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            Кабинет <span style={{ color: "var(--ink-3)", fontWeight: 400 }}>(необязательно)</span>
          </label>
          <input id="se-room" className="field" value={room} onChange={(e) => setRoom(e.target.value)} placeholder="5 корпус, 61" />
        </div>

        <div className="flex gap-3">
          <div className="flex-1 min-w-0">
            <label htmlFor="se-from" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
              {single ? "Дата пары" : "Первая дата"} {!single && <span style={{ color: "var(--ink-3)", fontWeight: 400 }}>(необяз.)</span>}
            </label>
            <div className="flex items-center gap-1">
              <input id="se-from" className="field tnum min-w-0" inputMode="numeric" value={fromDate} onChange={(e) => setFromDate(formatEntryDate(e.target.value))} placeholder="ДД.ММ" />
              <button type="button" aria-label="Календарь: первая дата" aria-expanded={calendar === "from"} className="shrink-0 w-10 h-11 flex items-center justify-center" style={{ color: "var(--accent)" }} onClick={() => setCalendar(calendar === "from" ? null : "from")}><CalendarDays size={20} /></button>
            </div>
          </div>
          {!single && <div className="flex-1 min-w-0">
            <label htmlFor="se-to" className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
              Последняя дата <span style={{ color: "var(--ink-3)", fontWeight: 400 }}>(необяз.)</span>
            </label>
            <div className="flex items-center gap-1">
              <input id="se-to" className="field tnum min-w-0" inputMode="numeric" value={toDate} onChange={(e) => setToDate(formatEntryDate(e.target.value))} placeholder="ДД.ММ" />
              <button type="button" aria-label="Календарь: последняя дата" aria-expanded={calendar === "to"} className="shrink-0 w-10 h-11 flex items-center justify-center" style={{ color: "var(--accent)" }} onClick={() => setCalendar(calendar === "to" ? null : "to")}><CalendarDays size={20} /></button>
            </div>
          </div>}
        </div>
        {calendar && <DatePicker key={calendar} initialDate={(calendar === "from" ? fromParsed : toParsed) ?? undefined} onPick={(iso) => {
          if (calendar === "from") setFromDate(toDisplay(iso));
          else setToDate(toDisplay(iso));
          setCalendar(null);
        }} />}
        {tried && dayBad && <p className="-mt-2 text-[13px]" style={{ color: "var(--danger)" }}>Выберите дату с понедельника по субботу; для регулярной пары проверьте день недели.</p>}
        <p className="-mt-2 text-[12.5px]" style={{ color: tried && rangeBad ? "var(--danger)" : "var(--ink-3)" }}>
          {tried && rangeBad
            ? "Проверьте даты: ДД.ММ или ДД.ММ.ГГГГ; начало не позже конца"
            : "Введите цифры или выберите дату в календаре. Без года — ближайшая будущая дата. Пусто = без ограничения."}
        </p>

        {!single && <div>
          <span className="block mb-1.5 text-[15px] font-semibold" style={{ color: "var(--ink-2)" }}>
            Какие недели
          </span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["both", "каждую"],
                ["numerator", "числитель"],
                ["denominator", "знаменатель"],
              ] as const
            ).map(([v, label]) => (
              <button key={v} type="button" className="chip" data-active={weekType === v} onClick={() => setWeekType(v)}>
                {label}
              </button>
            ))}
          </div>
        </div>}

        <div className="flex gap-3 mt-2">
          {editing && (
            <button
              type="button"
              aria-label="Удалить пару"
              className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl cursor-pointer transition-transform active:scale-95"
              style={{ background: "var(--danger-soft)", color: "var(--danger)" }}
              onClick={() => {
                setDeleteScope("one");
                setConfirmDelete(true);
              }}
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
