import { useState } from "react";
import { Plus } from "lucide-react";
import { Home } from "@/pages/Home";
import { Subjects } from "@/pages/Subjects";
import { Deadlines } from "@/pages/Deadlines";
import { Schedule } from "@/pages/Schedule";
import { BottomNav, type Tab } from "@/components/BottomNav";
import { SubjectDetail } from "@/components/SubjectDetail";
import { ItemSheet } from "@/components/ItemSheet";
import { useAppData } from "@/lib/store";

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [openSubjectId, setOpenSubjectId] = useState<string | null>(null);
  const [contextAdd, setContextAdd] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const d = useAppData();

  const openSubject = (id: string) => setOpenSubjectId(id);

  return (
    <div className="min-h-dvh" style={{ background: "var(--bg)" }}>
      {/* Рабочая колонка: на телефоне — во всю ширину, на компьютере — по центру */}
      <div className="mx-auto max-w-md min-h-dvh relative">
        <main className="pb-40">
          {tab === "home" && <Home onOpenSubject={openSubject} />}
          {tab === "schedule" && <Schedule onOpenSubject={openSubject} addRequested={contextAdd} onAddHandled={() => setContextAdd(false)} />}
          {tab === "subjects" && <Subjects onOpenSubject={openSubject} addRequested={contextAdd} onAddHandled={() => setContextAdd(false)} />}
          {tab === "deadlines" && <Deadlines onOpenSubject={openSubject} />}
        </main>

        {(d.subjects.length > 0 || tab === "subjects" || tab === "schedule") && !openSubjectId && (
          <button type="button" onClick={() => tab === "schedule" || tab === "subjects" ? setContextAdd(true) : setQuickAddOpen(true)} aria-label={tab === "schedule" ? "Добавить пару" : tab === "subjects" ? "Добавить предмет" : "Добавить задачу"}
            className="fixed z-30 flex h-16 w-16 items-center justify-center rounded-full cursor-pointer active:scale-95"
            style={{ right: "max(1.25rem, calc(50vw - 14rem + 1.25rem))", bottom: "calc(5.5rem + env(safe-area-inset-bottom))", background: "var(--accent)", color: "var(--on-accent)", boxShadow: "0 8px 24px -6px oklch(0.45 0.085 205 / 0.55)" }}>
            <Plus size={30} />
          </button>
        )}

        <BottomNav tab={tab} onChange={setTab} />

        {openSubjectId && (
          <SubjectDetail subjectId={openSubjectId} onClose={() => setOpenSubjectId(null)} />
        )}

        <ItemSheet
          open={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          subjectId={null}
          editing={null}
          editingSubjectId={null}
        />

      </div>
    </div>
  );
}
