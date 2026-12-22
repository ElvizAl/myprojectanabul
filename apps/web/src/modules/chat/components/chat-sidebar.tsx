import { useState, useRef, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  Cat,
  Ellipsis,
  LogOut,
  PanelLeft,
  Pencil,
  Search,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import type { ChatConversation } from "../types/chat.types";

function groupLabel(date: string) {
  const d = new Date(date),
    today = new Date();
  const diff =
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) /
    86400000;
  return diff <= 0
    ? "Hari ini"
    : diff === 1
      ? "Kemarin"
      : diff < 7
        ? "7 hari terakhir"
        : diff < 30
          ? "30 hari terakhir"
          : "Lebih lama";
}

export function ChatSidebar({
  name,
  conversations,
  activeId,
  disabled,
  loading,
  onClose,
  onSelect,
  onRetry,
  onSignOut,
  onChange,
}: {
  name: string;
  conversations: ChatConversation[];
  activeId: string | null;
  disabled: boolean;
  loading: boolean;
  onClose: () => void;
  onSelect: (id: string | null) => void;
  onRetry?: () => void;
  onSignOut?: () => void | Promise<void>;
  onChange: (id: string, title?: string) => Promise<boolean>;
}) {
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ chat: ChatConversation; remove: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (dialog) modal.current?.showModal();
  }, [dialog]);
  const groups = new Map<string, ChatConversation[]>();
  for (const c of conversations) {
    if (![c.title, c.catName].some((v) => v?.toLowerCase().includes(search.trim().toLowerCase())))
      continue;
    const label = groupLabel(c.updatedAt);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(c);
  }
  return (
    <div
      className="ac-side"
      onKeyDown={(e) => {
        if (e.key === "Escape") setMenu(null);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null);
      }}
    >
      <div className="ac-brand">
        <Link to="/">
          <span className="ac-logo">
            <Cat size={21} />
          </span>
          AnabulCare
        </Link>
        <button className="ac-icon" aria-label="Tutup sidebar" onClick={onClose}>
          <PanelLeft size={18} />
        </button>
      </div>
      <button
        className="ac-new"
        disabled={disabled}
        onClick={() => {
          setSearch("");
          onSelect(null);
        }}
      >
        <SquarePen size={17} />
        Chat baru
      </button>
      <label className="ac-search">
        <Search size={17} />
        <input
          type="search"
          aria-label="Cari chat"
          placeholder="Cari chat"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setMenu(null);
          }}
        />
      </label>
      <nav aria-label="Riwayat chat">
        {loading && <small>Memuat chat…</small>}
        {onRetry ? (
          <button onClick={onRetry}>Coba muat ulang</button>
        ) : (
          !loading &&
          !groups.size && (
            <small>{search ? "Chat tidak ditemukan" : "Belum ada riwayat chat"}</small>
          )
        )}
        {[...groups].map(([label, items]) => (
          <section key={label}>
            <h3>{label}</h3>
            {items.map((chat) => (
              <div key={chat.id} className="ac-row" data-current={activeId === chat.id}>
                <button
                  disabled={disabled}
                  title={chat.title}
                  aria-current={activeId === chat.id ? "page" : undefined}
                  onClick={() => {
                    setMenu(null);
                    onSelect(chat.id);
                  }}
                >
                  {chat.title}
                </button>
                <button
                  className="ac-icon"
                  disabled={disabled}
                  aria-label={"Opsi " + chat.title}
                  aria-expanded={menu === chat.id}
                  onClick={() => setMenu(menu === chat.id ? null : chat.id)}
                >
                  <Ellipsis size={17} />
                </button>
                {menu === chat.id && (
                  <div className="ac-options">
                    <button
                      onClick={() => {
                        setDialog({ chat, remove: false });
                        setMenu(null);
                      }}
                    >
                      <Pencil size={14} />
                      Ubah judul
                    </button>
                    <button
                      className="ac-danger"
                      onClick={() => {
                        setDialog({ chat, remove: true });
                        setMenu(null);
                      }}
                    >
                      <Trash2 size={14} />
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}
      </nav>
      <Link className="ac-cats" to="/cats">
        <Cat size={18} /> Kucingku
      </Link>
      <div className="ac-account">
        <span>{name.slice(0, 1).toUpperCase()}</span>
        <strong>{name}</strong>
        <button
          className="ac-icon"
          aria-label="Keluar"
          title="Keluar"
          disabled={saving || disabled}
          onClick={async () => {
            setSaving(true);
            try {
              await onSignOut?.();
            } finally {
              setSaving(false);
            }
          }}
        >
          <LogOut size={17} />
        </button>
      </div>
      {dialog && (
        <dialog
          ref={modal}
          aria-labelledby="edit-title"
          onCancel={(e) => {
            if (saving) e.preventDefault();
            else setDialog(null);
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const title = String(new FormData(e.currentTarget).get("title") ?? "").trim();
              if (saving || (!dialog.remove && !title)) return;
              setSaving(true);
              try {
                if (await onChange(dialog.chat.id, dialog.remove ? undefined : title))
                  setDialog(null);
              } finally {
                setSaving(false);
              }
            }}
          >
            <h2 id="edit-title">
              {dialog.remove ? "Hapus chat?" : "Ubah judul chat"}
              <button
                type="button"
                disabled={saving}
                aria-label="Tutup"
                className="ac-icon"
                onClick={() => setDialog(null)}
              >
                <X size={18} />
              </button>
            </h2>
            {dialog.remove ? (
              <p>Chat “{dialog.chat.title}” dan riwayat skrining terkait akan dihapus permanen.</p>
            ) : (
              <input
                name="title"
                aria-label="Judul"
                required
                maxLength={100}
                defaultValue={dialog.chat.title}
              />
            )}
            <footer>
              <button disabled={saving} type="button" onClick={() => setDialog(null)}>
                Batal
              </button>
              <button className={dialog.remove ? "ac-delete" : "ac-save"} disabled={saving}>
                {dialog.remove ? "Hapus" : "Simpan"}
              </button>
            </footer>
          </form>
        </dialog>
      )}
    </div>
  );
}
