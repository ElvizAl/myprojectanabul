import { useLayoutEffect, useRef } from "react";
import { ArrowUp, Square, X } from "lucide-react";

export function ChatComposer({
  value,
  change,
  send,
  disabled,
  busy,
  stop,
  editing,
  reset,
  children,
  placeholder,
}: {
  children: React.ReactNode;
  value: string;
  change: (value: string) => void;
  send: () => void;
  disabled: boolean;
  busy: boolean;
  stop?: () => void;
  editing: boolean;
  reset: () => void;
  placeholder: string;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = input.current;
    if (el) {
      el.style.height = "auto";
      if (value) el.style.height = Math.min(176, el.scrollHeight) + "px";
    }
  }, [value]);
  return (
    <form
      className="ac-compose"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim() && !busy && !disabled) send();
      }}
    >
      {editing && (
        <div className="ac-edit">
          Kirim versi baru tanpa mengubah riwayat
          <button type="button" className="ac-icon" onClick={reset} aria-label="Batal edit">
            <X size={16} />
          </button>
        </div>
      )}
      <textarea
        id="ac-input"
        ref={input}
        aria-label="Pesan"
        rows={1}
        maxLength={4000}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            !e.shiftKey &&
            !e.nativeEvent.isComposing &&
            window.matchMedia("(pointer: fine)").matches
          ) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <div className="ac-controls">
        {children}
        <span>{value.length > 3500 ? value.length + " / 4000" : ""}</span>
        {busy ? (
          <button
            key="stop"
            className="ac-send"
            type="button"
            disabled={!stop}
            onClick={stop}
            title="Hentikan jawaban"
            aria-label="Hentikan jawaban"
          >
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          <button
            key="send"
            className="ac-send"
            aria-label="Kirim pesan"
            disabled={disabled || !value.trim()}
          >
            <ArrowUp size={21} strokeWidth={2.3} />
          </button>
        )}
      </div>
    </form>
  );
}
