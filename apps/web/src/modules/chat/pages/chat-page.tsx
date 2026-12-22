import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { StreamMarkdown } from "@anvia/react";
import {
  ArrowDown,
  Cat,
  ChevronDown,
  Copy,
  HeartPulse,
  Leaf,
  MessageCircle,
  Moon,
  PanelLeft,
  Pencil,
  Plus,
  RefreshCw,
  Sun,
  Utensils,
  SquarePen,
} from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@anvia/ui/components/sheet";
import { useConsultation } from "../hooks/use-consultation";
import { ChatComposer } from "../components/chat-composer";
import { ChatQuestions } from "../components/chat-questions";
import { ChatResult } from "../components/chat-result";
import { ChatSidebar } from "../components/chat-sidebar";
import { ToolActivity } from "../components/tool-activity";
import "./chat.css";

const markdownComponents: React.ComponentProps<typeof StreamMarkdown>["components"] = {
  img: () => null,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
};
const ideas = [
  { icon: HeartPulse, label: "Kenali gejala", text: "Apa saja tanda kucing sedang sakit?" },
  {
    icon: Utensils,
    label: "Makanan & nutrisi",
    text: "Bagaimana memilih makanan yang sesuai untuk kucing?",
  },
  { icon: Leaf, label: "Perawatan harian", text: "Bantu susun rutinitas perawatan harian kucing." },
];

function WelcomeCat() {
  return (
    <svg
      className="ac-art"
      viewBox="0 0 156 86"
      fill="none"
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g stroke="#d4a05b" strokeWidth="2">
        <path d="M19 37q0 7-6 7 6 0 6 7 0-7 6-7-6 0-6-7Z" fill="#ffd58c" />
        <path d="M137 15q0 9-7 9 7 0 7 9 0-9 7-9-7 0-7-9Z" fill="#ffd58c" />
      </g>
      <g stroke="currentColor" strokeWidth="2.4">
        <path
          fill="#fff7e5"
          d="M39 69Q30 58 37 39L39 13Q40 5 47 9L67 23Q78 20 90 23L109 9Q116 5 117 14L119 40Q126 57 116 69Z"
        />
        <path
          d="M42 34 44 15 60 26Q49 27 42 34M96 26 112 15 114 34Q106 27 96 26"
          fill="#edaf83"
          stroke="none"
        />
        <path d="M67 24q2 10 6 10l3-11h5l3 11q4 0 6-10" fill="#e7aa62" stroke="none" />
        <path d="M54 48q4-6 9 0m30 0q4-6 9 0M72 55q3 5 6 0 3 5 6 0m-8-4h4l-2 2Z" />
        <path d="m40 51-12-3m12 9-12 2m88-8 12-3m-12 9 12 2M13 70h130" />
        <path
          d="M44 72q0-11 11-11t11 11q0 8-11 8t-11-8Zm46 0q0-11 11-11t11 11q0 8-11 8t-11-8Z"
          fill="#fff7e5"
        />
        <path d="M52 79v-4m6 4v-4m40 4v-4m6 4v-4" strokeWidth="1.6" />
        <path d="M49 55h7m44 0h7" stroke="#efaf8d" strokeWidth="4" />
      </g>
    </svg>
  );
}

export function ChatPage({
  name,
  userId,
  cats,
  catsLoading,
  onRetryCats,
  onSignOut,
}: {
  name: string;
  userId: string;
  cats: Array<{ id: string; name: string; photoUrl?: string }>;
  catsLoading: boolean;
  onRetryCats?: () => void;
  onSignOut?: () => void | Promise<void>;
}) {
  const [sidebar, setSidebar] = useState(true),
    [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("ac-theme") === "dark");
  const [catId, setCatId] = useState<string | null>(null);
  const [value, setValue] = useState(""),
    [editing, setEditing] = useState(false);
  const [away, setAway] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDetailsElement>(null);
  const { activeId, conversations, history, busy, changing, select, run, change, stop } =
    useConsultation(userId);
  const active = conversations.data?.find((c) => c.id === activeId);
  const chosen = activeId ? active?.catId : catId;
  const selected = cats.find((c) => c.id === chosen);
  const profile = selected?.name ?? active?.catName;
  const messages = history.data?.messages;
  const pending = history.data?.pending;
  const saved = history.data?.screening;
  const locked = busy || changing;
  const disabled = locked || !!pending || !!(activeId && (!active || !history.data));
  const stick = useRef(true);
  const bottom = useCallback(() => {
    const el = scroll.current;
    if (el) el.scrollTop = el.scrollHeight;
    stick.current = true;
    setAway(false);
  }, []);
  useEffect(() => {
    const log = scroll.current?.firstElementChild;
    if (!activeId || !log) return;
    const observer = new ResizeObserver(() => {
      if (stick.current) bottom();
    });
    observer.observe(log);
    return () => observer.disconnect();
  }, [activeId, bottom]);
  function reset() {
    setValue("");
    setEditing(false);
  }
  function choose(id: string | null, profileId: string | null = null) {
    if (locked) return;
    select(id);
    setCatId(profileId);
    reset();
    setMobile(false);
    bottom();
    if (picker.current) picker.current.open = false;
  }
  function draft(text: string, edit = false) {
    setValue(text);
    setEditing(edit);
    document.getElementById("ac-input")?.focus();
  }
  async function send(text: string, fromDraft = true) {
    if (disabled || !text.trim()) return;
    bottom();
    const oldEdit = editing;
    if (fromDraft) reset();
    const ok = await run({ message: text.trim(), catId: chosen ?? undefined });
    if (!ok && fromDraft) {
      setValue((current) => current || text);
      setEditing(oldEdit);
    }
  }
  const sideProps = {
    name,
    conversations: conversations.data ?? [],
    activeId,
    disabled: locked,
    loading: conversations.isPending,
    onSelect: choose,
    onRetry: conversations.isError ? () => void conversations.refetch() : undefined,
    onSignOut,
    onChange: async (id: string, title?: string) => {
      const ok = await change(id, title);
      if (ok && title === undefined && id === activeId) {
        reset();
        setCatId(null);
        setMobile(false);
      }
      return ok;
    },
  };
  const theme = dark ? "ac ac-dark" : "ac";
  const composer = (
    <ChatComposer
      value={value}
      change={setValue}
      editing={editing}
      reset={reset}
      send={() => void send(value)}
      disabled={disabled && !busy}
      busy={busy}
      stop={stop}
      placeholder={
        profile ? "Ceritakan kondisi " + profile + "…" : "Tanya apa saja tentang kucingmu…"
      }
    >
      <details
        className="ac-picker"
        ref={picker}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.open = false;
        }}
      >
        <summary title="Pilih profil konsultasi">
          {selected?.photoUrl ? (
            <img src={selected.photoUrl} alt="" />
          ) : profile ? (
            <Cat size={16} />
          ) : (
            <MessageCircle size={16} />
          )}
          <span>{profile ?? "Konsultasi umum"}</span>
          <ChevronDown size={14} />
        </summary>
        <div>
          {activeId && <small>Ganti profil untuk chat baru</small>}
          <button
            type="button"
            disabled={locked}
            aria-pressed={!chosen}
            onClick={() => {
              if (activeId) choose(null);
              else {
                setCatId(null);
                if (picker.current) picker.current.open = false;
              }
            }}
          >
            <MessageCircle size={16} />
            Konsultasi umum
          </button>
          {catsLoading && <small>Memuat profil…</small>}
          {onRetryCats && (
            <button type="button" onClick={onRetryCats}>
              Coba muat profil lagi
            </button>
          )}
          {cats.map((c) => (
            <button
              key={c.id}
              disabled={locked}
              type="button"
              aria-pressed={chosen === c.id}
              onClick={() => {
                if (!activeId) {
                  setCatId(c.id);
                  if (picker.current) picker.current.open = false;
                } else choose(null, c.id);
              }}
            >
              {c.photoUrl ? <img src={c.photoUrl} alt="" /> : <Cat size={16} />}
              {c.name}
            </button>
          ))}
          <Link to="/cats">
            <Plus size={16} />
            Tambah kucing
          </Link>
        </div>
      </details>
    </ChatComposer>
  );
  return (
    <div className={theme + " ac-shell"}>
      {sidebar && (
        <aside>
          <ChatSidebar {...sideProps} onClose={() => setSidebar(false)} />
        </aside>
      )}
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent
          side="left"
          className={theme + " w-[290px] gap-0 border-0 p-0 [&>button]:hidden"}
        >
          <SheetTitle className="sr-only">Navigasi</SheetTitle>
          <SheetDescription className="sr-only">Riwayat dan profil</SheetDescription>
          <ChatSidebar {...sideProps} onClose={() => setMobile(false)} />
        </SheetContent>
      </Sheet>
      <main>
        <header>
          <button
            className="ac-icon ac-mobile"
            aria-label="Buka navigasi"
            onClick={() => setMobile(true)}
          >
            <PanelLeft size={20} />
          </button>
          {!sidebar && (
            <button
              className="ac-icon ac-desktop"
              aria-label="Buka sidebar"
              onClick={() => setSidebar(true)}
            >
              <PanelLeft size={19} />
            </button>
          )}
          <h1>
            {active?.title ?? <span className={sidebar ? "ac-mobile-title" : ""}>AnabulCare</span>}
          </h1>
          <button
            className="ac-icon"
            title={dark ? "Mode terang" : "Mode gelap"}
            aria-label={dark ? "Mode terang" : "Mode gelap"}
            onClick={() => {
              localStorage.setItem("ac-theme", dark ? "light" : "dark");
              setDark(!dark);
            }}
          >
            {dark ? <Sun size={19} /> : <Moon size={18} />}
          </button>
          <button
            className="ac-icon"
            disabled={locked}
            title="Chat baru"
            aria-label="Chat baru"
            onClick={() => choose(null)}
          >
            <SquarePen size={18} />
          </button>
        </header>
        {!activeId ? (
          <div className="ac-empty">
            <div className="ac-width">
              <WelcomeCat />
              <h2>
                {profile ? "Ada apa dengan " + profile + "?" : "Apa yang ingin kamu tanyakan?"}
              </h2>
              {composer}
              <div className="ac-ideas">
                {ideas.map(({ label, icon: Icon, text }) => (
                  <button key={label} disabled={locked} onClick={() => draft(text)}>
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div
              className="ac-scroll"
              ref={scroll}
              onScroll={(e) => {
                const el = e.currentTarget;
                stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 96;
                setAway(!stick.current);
              }}
            >
              <div className="ac-width ac-log">
                {history.isPending ? (
                  <p role="status">Memuat chat…</p>
                ) : history.isError ? (
                  <button onClick={() => void history.refetch()}>
                    Chat gagal dimuat. Coba lagi
                  </button>
                ) : !messages?.length && !busy ? (
                  <p>Kirim pesan untuk memulai.</p>
                ) : null}
                {messages?.map((m, i) => {
                  const user = m.role === "user",
                    prev = messages[i - 1];
                  const live = busy && i === messages.length - 1 && !user && !m.result;
                  return (
                    <article key={m.id} className={user ? "ac-user" : "ac-assistant"}>
                      {!user && <ToolActivity parts={m.parts} />}
                      {m.text &&
                        (user ? (
                          <div className="ac-bubble">{m.text}</div>
                        ) : (
                          <StreamMarkdown
                            className="ac-md"
                            content={m.text}
                            components={markdownComponents}
                          />
                        ))}
                      {m.result && <ChatResult result={m.result} />}
                      {!live && m.text && (
                        <div className="ac-actions">
                          <button
                            className="ac-icon"
                            aria-label="Salin pesan"
                            title="Salin"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(m.text);
                                toast.success("Pesan disalin");
                              } catch {
                                toast.error("Tidak bisa menyalin pesan");
                              }
                            }}
                          >
                            <Copy size={15} />
                          </button>
                          {user ? (
                            <button
                              className="ac-icon"
                              disabled={disabled}
                              title="Edit sebagai pesan baru"
                              aria-label="Edit sebagai pesan baru"
                              onClick={() => draft(m.text, true)}
                            >
                              <Pencil size={15} />
                            </button>
                          ) : (
                            prev?.role === "user" &&
                            i === messages.length - 1 && (
                              <button
                                className="ac-icon"
                                disabled={disabled}
                                aria-label="Tanyakan ulang"
                                title="Tanyakan ulang sebagai pesan baru"
                                onClick={() => void send(prev.text, false)}
                              >
                                <RefreshCw size={15} />
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
                {busy && (
                  <div role="status" className="ac-dots" aria-label="Menyiapkan jawaban">
                    <i />
                    <i />
                    <i />
                  </div>
                )}
                {saved && !messages?.some((m) => m.result?.message === saved.message) && (
                  <ChatResult result={saved} showMessage />
                )}
                {pending && (
                  <ChatQuestions
                    key={pending.id}
                    interaction={pending}
                    disabled={locked}
                    onAnswer={async (response) => {
                      bottom();
                      await run({ interactionId: pending.id, response });
                    }}
                  />
                )}
              </div>
            </div>
            <div className="ac-width ac-bottom">
              {away && (
                <button className="ac-down" aria-label="Ke pesan terakhir" onClick={bottom}>
                  <ArrowDown size={17} />
                </button>
              )}
              {pending && !busy ? (
                <button className="ac-pending" onClick={bottom}>
                  Lengkapi pertanyaan di atas
                </button>
              ) : (
                composer
              )}
            </div>
          </>
        )}
        <footer>AI bisa keliru. Konsultasikan kondisi kucingmu dengan dokter hewan.</footer>
      </main>
    </div>
  );
}
