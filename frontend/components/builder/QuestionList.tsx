"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, GitBranch, GripVertical, Hand, MoreHorizontal, PartyPopper, Plus, Trash2 } from "lucide-react";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import { cn } from "@/lib/cn";
import { typeMeta } from "@/lib/questionTypes";
import type { QuestionDraft } from "@/lib/types";
import { THANKS_ID, WELCOME_ID, type Builder } from "./useBuilder";

function SortableRow({
  question,
  index,
  selected,
  builder,
}: {
  question: QuestionDraft;
  index: number;
  selected: boolean;
  builder: Builder;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: question.id });
  const meta = typeMeta(question.type);
  const Icon = meta.icon;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative list-none", isDragging && "z-20 opacity-90")}
    >
      <div
        onClick={() => builder.setSelectedId(question.id)}
        className={cn(
          "group flex cursor-pointer items-center gap-1.5 rounded-lg border py-2 pr-1.5 pl-1 transition",
          selected ? "border-accent bg-accent-soft" : "border-transparent hover:bg-surface-2",
          isDragging && "bg-surface shadow-xl",
        )}
      >
        <button
          type="button"
          aria-label={`Drag to reorder question ${index + 1}`}
          className="grid h-7 w-5 shrink-0 cursor-grab touch-none place-items-center rounded text-muted opacity-60 group-hover:opacity-100 active:cursor-grabbing"
          onClick={(e) => e.stopPropagation()}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={16} />
        </button>
        <span
          className="grid h-7 w-7 shrink-0 place-items-center rounded text-white"
          style={{ background: meta.color }}
          title={meta.label}
        >
          <Icon size={14} />
        </span>
        <span className="w-4 shrink-0 text-center text-xs text-muted">{index + 1}</span>
        <span className={cn("min-w-0 flex-1 truncate text-sm", !question.title && "text-muted italic")}>
          {question.title || "Your question here"}
        </span>
        {((question.logic.rules?.length ?? 0) > 0 || question.logic.default_goto) && (
          <GitBranch size={14} className="shrink-0 text-accent" aria-label="Has logic" />
        )}
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu
            trigger={({ toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-label={`Actions for question ${index + 1}`}
                className="grid h-7 w-7 place-items-center rounded text-muted opacity-0 transition group-hover:opacity-100 hover:bg-surface-3 focus-visible:opacity-100"
              >
                <MoreHorizontal size={16} />
              </button>
            )}
            items={[
              { label: "Duplicate", icon: <Copy size={15} />, onSelect: () => builder.duplicateQuestion(question.id) },
              { label: "Delete", icon: <Trash2 size={15} />, danger: true, onSelect: () => builder.deleteQuestion(question.id) },
            ]}
          />
        </div>
      </div>
    </li>
  );
}

function ScreenRow({
  label,
  icon,
  selected,
  onClick,
  badge,
}: {
  label: string;
  icon: React.ReactNode;
  selected: boolean;
  onClick: () => void;
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg border py-2 pr-2 pl-3 text-left text-sm transition",
        selected ? "border-accent bg-accent-soft" : "border-transparent hover:bg-surface-2",
      )}
    >
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded bg-surface-3 text-muted">{icon}</span>
      <span className="flex-1">{label}</span>
      {badge && <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[11px] text-muted">{badge}</span>}
    </button>
  );
}

/** Left panel: welcome screen, drag-sortable questions, thank-you screen. */
export function QuestionList({ builder, onAdd }: { builder: Builder; onAdd: () => void }) {
  const { form, questions, selectedId } = builder;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), // so a click still selects
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = questions.findIndex((q) => q.id === active.id);
    const to = questions.findIndex((q) => q.id === over.id);
    if (from >= 0 && to >= 0) builder.moveQuestion(from, to);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Content</h2>
        <span className="text-xs text-muted">{questions.length} questions</span>
      </div>

      <div className="thin-scroll flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        <ScreenRow
          label="Welcome screen"
          icon={<Hand size={14} />}
          selected={selectedId === WELCOME_ID}
          onClick={() => builder.setSelectedId(WELCOME_ID)}
          badge={form?.welcome.enabled ? "On" : "Off"}
        />

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
            <ol className="space-y-1">
              {questions.map((q, i) => (
                <SortableRow key={q.id} question={q} index={i} selected={selectedId === q.id} builder={builder} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>

        {questions.length === 0 && (
          <p className="rounded-lg border border-dashed border-border-strong px-3 py-6 text-center text-sm text-muted">
            No questions yet. Add your first one below.
          </p>
        )}

        <ScreenRow
          label="Thank you screen"
          icon={<PartyPopper size={14} />}
          selected={selectedId === THANKS_ID}
          onClick={() => builder.setSelectedId(THANKS_ID)}
        />
      </div>

      <div className="border-t border-border p-3">
        <button
          type="button"
          onClick={onAdd}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-border-strong text-sm font-medium transition hover:bg-surface-2"
        >
          <Plus size={16} /> Add content
        </button>
      </div>
    </div>
  );
}
