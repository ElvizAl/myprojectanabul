import { useState } from "react";
import type {
  ChatInteractionRequest,
  ChatInteractionResponse,
} from "../chat.types";

export function ChatQuestions({
  interaction,
  disabled,
  onAnswer,
}: {
  interaction: ChatInteractionRequest;
  disabled: boolean;
  onAnswer: (response: ChatInteractionResponse) => Promise<void> | void;
}) {
  const [answers, setAnswers] = useState<Partial<Record<string, string>>>({});
  if (interaction.type !== "tool-question") return null;

  return (
    <form
      className="mt-5 space-y-4 rounded-2xl border border-[#dce1d4] bg-[#f7f9f2] p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (
          disabled ||
          interaction.questions.some((question) => !answers[question.id]?.trim())
        ) {
          return;
        }
        void onAnswer({
          type: "tool-question",
          answers: interaction.questions.map((question) => ({
            questionId: question.id,
            value: answers[question.id]?.trim() ?? "",
          })),
        });
      }}
    >
      <p className="text-xs font-medium text-[#718567]">
        Bantu ceritakan sedikit lagi
      </p>
      {interaction.questions.map((question) => (
        <fieldset key={question.id} disabled={disabled} className="space-y-2">
          <legend className="mb-2 text-sm leading-6 text-[#46523f]">
            {question.text}
          </legend>
          {question.choices?.map((choice) => (
            <label
              key={choice.value}
              className="mr-3 inline-flex items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name={question.id}
                value={choice.value}
                checked={answers[question.id] === choice.value}
                onChange={() =>
                  setAnswers((previous) => ({
                    ...previous,
                    [question.id]: choice.value,
                  }))
                }
                className="accent-[#718567]"
              />
              {choice.label}
            </label>
          ))}
          {(!question.choices?.length || question.allowCustom) && (
            <textarea
              aria-label={question.text}
              required={!question.choices?.length}
              maxLength={4000}
              rows={2}
              value={
                question.choices?.some(
                  (choice) => choice.value === answers[question.id],
                )
                  ? ""
                  : (answers[question.id] ?? "")
              }
              onChange={(event) =>
                setAnswers((previous) => ({
                  ...previous,
                  [question.id]: event.target.value,
                }))
              }
              placeholder={
                question.choices?.length
                  ? "Atau tulis jawaban lain…"
                  : "Ceritakan yang kamu amati, atau tulis tidak tahu…"
              }
              className="block w-full resize-y rounded-xl border border-[#dce1d4] bg-white p-3 text-sm outline-none focus:border-[#7b916e]"
            />
          )}
        </fieldset>
      ))}
      <button
        disabled={
          disabled ||
          interaction.questions.some((question) => !answers[question.id]?.trim())
        }
        type="submit"
        className="rounded-xl bg-[#526e45] px-4 py-2.5 text-xs font-medium text-white disabled:opacity-50"
      >
        {disabled ? "Mengirim jawaban…" : "Kirim jawaban"}
      </button>
    </form>
  );
}
