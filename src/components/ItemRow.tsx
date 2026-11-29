// Строка чек-листа: галочка, название, детали, дата, редактирование.
import { useState } from "react";
import { LinkedText } from "./LinkedText";
import { Check, Pencil } from "lucide-react";
import { DateBadge, Sheet } from "./Bits";
import { daysUntil, relLabel } from "@/lib/dates";
import { updateItem } from "@/lib/store";
import type { SubjectItem } from "@/types";

export function ItemRow({
  subjectId,
  item,
  onEdit,
}: {
  subjectId: string;
  item: SubjectItem;
  onEdit: () => void;
}) {
  const [completeOpen, setCompleteOpen] = useState(false);
  const toggle = () => { if (item.done) updateItem(subjectId, item.id, { done: false }); else setCompleteOpen(true); };

  const urgency = (() => {
    if (!item.date) return null;
    const n = daysUntil(item.date);
    if (item.done) return "ok" as const;
    if (n < 0) return "over" as const;
    if (n <= 7) return "soon" as const;
    return "ok" as const;
  })();

  return (
    <div className="hairline-b flex items-stretch">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={item.done}
        aria-label={item.done ? `Снять отметку: ${item.title}` : `Отметить выполненным: ${item.title}`}
        className="flex items-start gap-3 py-3.5 pr-3 text-left cursor-pointer min-h-[56px]"
      >
        <span
          className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full transition-all duration-150"
          style={{
            background: item.done ? "var(--ok)" : "transparent",
            border: item.done ? "none" : "2px solid var(--ink-3)",
          }}
        >
          {item.done && <Check size={16} strokeWidth={3} color="var(--on-accent)" />}
        </span>
      </button>
        <span className="flex-1 min-w-0 py-3.5 break-words whitespace-pre-wrap">
          <span
            className="block text-[16px] leading-snug transition-colors"
            style={{
              color: item.done ? "var(--ink-3)" : "var(--ink)",
              textDecoration: item.done ? "line-through" : "none",
              textDecorationColor: "var(--ink-3)",
            }}
          >
            <LinkedText text={item.title}/>
          </span>
          {item.details && (
            <span className="block mt-1 text-[13.5px] leading-snug" style={{ color: "var(--ink-3)" }}>
              <LinkedText text={item.details}/>
            </span>
          )}
          {item.date && urgency && (
            <span className="inline-block mt-1.5">
              <DateBadge label={relLabel(item.date)} urgent={urgency} />
            </span>
          )}
        </span>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Изменить: ${item.title}`}
        className="flex w-[44px] items-center justify-center cursor-pointer"
        style={{ color: "var(--ink-3)" }}
      >
        <Pencil size={17} />
      </button>
      <Sheet open={completeOpen} onClose={() => setCompleteOpen(false)} title="Задача выполнена?">
        <p className="break-words whitespace-pre-wrap">{item.title}</p>
        <div className="flex gap-2 mt-4"><button type="button" className="chip flex-1" onClick={() => setCompleteOpen(false)}>Отмена</button><button type="button" className="btn-primary flex-1" onClick={() => {setCompleteOpen(false); updateItem(subjectId, item.id, {done:true});}}>Выполнено</button></div>
      </Sheet>
    </div>
  );
}
