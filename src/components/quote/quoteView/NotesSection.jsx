import React from "react";
import Card from "@/components/ui/Card";
import { SectionHeader } from "../../../utils/helperFunctions";

const NOTE_FIELDS = [
  { key: "notes", label: "Customer Notes" },
  { key: "adminnotes", label: "Admin Notes" },
  { key: "payment_notes", label: "Payment Notes" },
];

const NoteItem = ({ label, content }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
      {label}
    </label>
    <div className="min-h-[64px] p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
      {content ? (
        content
      ) : (
        <span className="italic text-slate-300 dark:text-slate-600">
          No notes added
        </span>
      )}
    </div>
  </div>
);

const NotesSection = ({ quote }) => {
  return (
    <Card>
      <SectionHeader icon="ph:note-pencil" title="Notes" />
      <div className="space-y-4">
        {NOTE_FIELDS.map(({ key, label }) => (
          <NoteItem key={key} label={label} content={quote?.[key]} />
        ))}
      </div>
    </Card>
  );
};

export default React.memo(NotesSection);
