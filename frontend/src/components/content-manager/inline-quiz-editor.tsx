"use client";

import React from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface EditableQuestion {
  question_text: string;
  options_json: string[];
  correct_index: number | null;
  explanation: string;
}

export function InlineQuizEditor({
  title,
  points,
  questions,
  onTitleChange,
  onPointsChange,
  onQuestionsChange,
}: {
  title: string;
  points: number;
  questions: EditableQuestion[];
  onTitleChange: (value: string) => void;
  onPointsChange: (value: number) => void;
  onQuestionsChange: (next: EditableQuestion[]) => void;
}) {
  const missingCount = questions.filter((q) => q.correct_index === null).length;

  const updateQuestion = (index: number, patch: Partial<EditableQuestion>) => {
    onQuestionsChange(
      questions.map((q, i) => (i === index ? { ...q, ...patch } : q))
    );
  };

  const addQuestion = () => {
    onQuestionsChange([
      ...questions,
      {
        question_text: "",
        options_json: ["", "", "", ""],
        correct_index: 0,
        explanation: "",
      },
    ]);
  };

  const removeQuestion = (index: number) => {
    onQuestionsChange(questions.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-12 dark:border-slate-800 dark:bg-[#111827]">
        <div className="space-y-1 sm:col-span-9">
          <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Quiz Title
          </label>
          <Input
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="e.g. Day 2 Warm-up Quiz"
            className="h-9 text-[13.5px] font-semibold"
          />
        </div>
        <div className="space-y-1 sm:col-span-3">
          <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            XP Reward
          </label>
          <Input
            type="number"
            min={0}
            max={500}
            value={points}
            onChange={(e) => onPointsChange(Number(e.target.value) || 0)}
            className="h-9 text-[13.5px]"
          />
        </div>
      </div>

      {questions.length > 0 && (
        <div
          className={`rounded-lg px-4 py-2.5 text-[12.5px] font-semibold ${
            missingCount === 0
              ? "bg-[#E3F9F1] text-[#053B2C] dark:bg-emerald-500/15 dark:text-[#03EF62]"
              : "bg-[#FFF3E4] text-[#9A3412] dark:bg-amber-500/15 dark:text-amber-300"
          }`}
        >
          {missingCount === 0
            ? "All questions have an answer key marked — ready to publish."
            : `Click the correct option on ${missingCount} question${missingCount > 1 ? "s" : ""} below.`}
        </div>
      )}

      <div className="space-y-4">
        {questions.map((q, qIdx) => (
          <div
            key={qIdx}
            className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                  Question {qIdx + 1}
                </span>
                <Input
                  value={q.question_text}
                  onChange={(e) =>
                    updateQuestion(qIdx, { question_text: e.target.value })
                  }
                  placeholder="Enter question..."
                  className="text-[13.5px] font-semibold"
                />
              </div>
              <button
                type="button"
                onClick={() => removeQuestion(qIdx)}
                title="Remove question"
                className="mt-5 rounded p-1.5 text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {q.options_json.map((opt, optIdx) => {
                const isCorrect = q.correct_index === optIdx;
                return (
                  <div
                    key={optIdx}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition ${
                      isCorrect
                        ? "border-[#059669] bg-[#E3F9F1] dark:border-[#03EF62] dark:bg-emerald-500/15"
                        : "border-[#E2E8F0] bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-900"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestion(qIdx, { correct_index: optIdx })
                      }
                      title="Mark as correct answer"
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition cursor-pointer ${
                        isCorrect
                          ? "bg-[#059669] text-white dark:bg-[#03EF62] dark:text-[#05192D]"
                          : "border border-[#CBD5E1] bg-white text-[#475569] hover:border-[#05192D] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        String.fromCharCode(65 + optIdx)
                      )}
                    </button>
                    <input
                      value={opt}
                      onChange={(e) => {
                        const nextOpts = [...q.options_json];
                        nextOpts[optIdx] = e.target.value;
                        updateQuestion(qIdx, { options_json: nextOpts });
                      }}
                      placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                      className="w-full bg-transparent text-[13px] font-medium text-[#05192D] outline-none dark:text-white"
                    />
                  </div>
                );
              })}
            </div>

            <Input
              value={q.explanation}
              onChange={(e) =>
                updateQuestion(qIdx, { explanation: e.target.value })
              }
              placeholder="Optional explanation shown after student submits..."
              className="h-9 text-[12.5px]"
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addQuestion}
        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#05192D] hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
      >
        <Plus className="h-4 w-4" />
        Add Question
      </button>
    </div>
  );
}
