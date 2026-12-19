import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Cat,
  Check,
  Heart,
  Leaf,
  MessageCircle,
  PanelLeft,
  PawPrint,
  Plus,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@anvia/ui/components/sheet";
import type { ChatInteractionResponse } from "../types/chat.types";
import { useChat } from "../hooks/use-chat";
import { ChatComposer } from "../components/chat-composer";
import { ChatQuestions } from "../components/chat-questions";
import { ChatResult } from "../components/chat-result";
import { ChatSidebar } from "../components/chat-sidebar";
import { ToolActivity } from "../components/tool-activity";

const topics = [
  {
    icon: Heart,
    title: "Ada perubahan kebiasaan",
    text: "Apa saja yang perlu dicatat saat kebiasaan kucing berubah?",
    color: "text-[#a17b55]",
  },
  {
    icon: Leaf,
    title: "Tanya perawatan harian",
    text: "Bantu saya menyusun rutinitas perawatan kucing.",
    color: "text-[#718567]",
  },
  {
    icon: Cat,
    title: "Kenali profil si kecil",
    text: "Informasi apa yang perlu saya isi di profil kucing?",
    color: "text-[#687e93]",
  },
];

export function ChatPage({
  name,
  userId,
  cats,
  catsLoading,
  onRetryCats,
  onSignOut,
}: {
  name: string;
  userId?: string;
  cats: Array<{ id: string; name: string; photoUrl?: string }>;
  catsLoading: boolean;
  onRetryCats?: () => void;
  onSignOut?: () => void | Promise<void>;
}) {
  const [sidebar, setSidebar] = useState(true);
  const [mobile, setMobile] = useState(false);
  const { activeId, conversations, history, busy, select, run } = useChat(userId);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [generalChat, setGeneralChat] = useState(false);
  const [suggestion, setSuggestion] = useState({ text: "", key: 0 });
  const bottom = useRef<HTMLDivElement>(null);
  const active = conversations.data?.find((item) => item.id === activeId);
  const selectedCat = cats.find((cat) => cat.id === (active ? active.catId : selectedCatId));
  const activeMessages = history.data?.messages;
  const pendingInteraction = history.data?.pending;
  const savedScreening = history.data?.screening;
  const canChat = Boolean(selectedCat || (active ? active.catId === null : generalChat));

  useEffect(() => {
    if (!activeMessages && !pendingInteraction) return;
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeMessages, pendingInteraction]);

  function selectChat(id: string | null) {
    if (busy) return;
    select(id);
    if (!id) {
      setSelectedCatId(null);
      setGeneralChat(false);
    }
    setSuggestion((prev) => ({ text: "", key: prev.key + 1 }));
    setMobile(false);
  }

  function send(message: string) {
    if (!canChat || (activeId && !history.data)) {
      return Promise.resolve(false);
    }
    return run({ message, catId: selectedCat?.id });
  }

  async function answer(response: ChatInteractionResponse) {
    if (pendingInteraction) await run({ interactionId: pendingInteraction.id, response });
  }

  const sidebarProps = {
    name,
    conversations: conversations.data ?? [],
    activeId,
    onSelect: selectChat,
    onNew: () => selectChat(null),
    onSignOut,
    loadingId: history.isFetching ? activeId : null,
    disabled: busy,
    loading: conversations.isPending,
    onRetry: conversations.isError ? () => void conversations.refetch() : undefined,
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-[#fafbf8] font-sans text-[#263e32] selection:bg-[#dce6d4] [&_button]:transition-colors [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-offset-4 [&_button]:focus-visible:outline-[#7b916e]">
      {sidebar && (
        <aside className="hidden w-[252px] shrink-0 border-r border-[#e3e7de] lg:block">
          <ChatSidebar {...sidebarProps} onClose={() => setSidebar(false)} />
        </aside>
      )}
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent
          side="left"
          className="w-[280px] gap-0 border-[#e3e7de] bg-[#f1f3ed] p-0 text-[#263e32] [&>button]:hidden"
        >
          <SheetTitle className="sr-only">Navigasi AnabulCare</SheetTitle>
          <SheetDescription className="sr-only">Percakapan dan profil kucing</SheetDescription>
          <ChatSidebar {...sidebarProps} onClose={() => setMobile(false)} />
        </SheetContent>
      </Sheet>
      <main className="flex min-w-0 flex-1 flex-col bg-[#fffefa]">
        <header className="flex h-[72px] shrink-0 items-center justify-between gap-3 border-b border-[#eceee6] px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label="Buka navigasi"
              onClick={() => setMobile(true)}
              className="rounded-xl p-2 text-[#788273] hover:bg-[#f0f3eb] lg:hidden"
            >
              <PanelLeft size={19} />
            </button>
            {!sidebar && (
              <button
                aria-label="Buka sidebar"
                onClick={() => setSidebar(true)}
                className="hidden rounded-xl p-2 text-[#788273] hover:bg-[#f0f3eb] lg:block"
              >
                <PanelLeft size={19} />
              </button>
            )}
            <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#edf2e7] text-[#728666]">
              {selectedCat?.photoUrl ? (
                <img src={selectedCat.photoUrl} alt="" className="size-full object-cover" />
              ) : (
                <MessageCircle size={17} aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold">
                {active
                  ? active.catName
                    ? `Cerita ${active.catName}`
                    : "Tanya kesehatan umum"
                  : "Ruang cerita"}
              </h1>
              <p className="mt-0.5 text-[11px] text-[#899181]">Teman memahami si kecil</p>
            </div>
          </div>
          <Link
            to="/cats"
            aria-label="Kucingku"
            className="flex shrink-0 items-center gap-2 rounded-xl border border-[#e4e8dd] px-3 py-2 text-xs text-[#61715b] hover:bg-[#f1f4ed]"
          >
            <Cat size={15} />
            <span className="hidden sm:inline">Kucingku</span>
            <ArrowUpRight size={13} />
          </Link>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8">
          {!active ? (
            <div className="mx-auto flex min-h-full max-w-[680px] flex-col justify-center py-4 sm:py-4">
              <div className="mb-3 flex items-center justify-center gap-3">
                <div className="relative flex size-11 items-center justify-center rounded-2xl bg-[#edf2e5] text-[#718666]">
                  <Cat size={25} strokeWidth={1.35} aria-hidden="true" />
                  <span className="absolute -right-2 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-[#fffefa] bg-[#efdfcd] text-[#a27e55]">
                    <Heart size={9} fill="currentColor" aria-hidden="true" />
                  </span>
                </div>
                <p className="text-xs text-[#8a9283]">
                  Hai, {name.split(" ")[0]} <span aria-hidden="true">🐾</span>
                </p>
              </div>
              <h2 className="text-center font-heading text-[28px] leading-[1.2] font-medium tracking-[-1px] sm:text-[36px]">
                Cerita kecil,
                <br />
                <span className="font-serif text-[#7b8e6e] italic">perhatian sepenuh hati.</span>
              </h2>
              <p className="mx-auto mt-3 max-w-md text-center text-[13px] leading-6 text-[#899080]">
                Pilih kucingmu dan ceritakan apa yang berubah hari ini.
              </p>

              <div className="mt-5 rounded-[20px] border border-[#e7eadf] bg-[#f8f9f3] p-3 sm:p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p
                    id="cat-selection-label"
                    className="text-[11px] font-semibold tracking-[0.04em] text-[#7c8771]"
                  >
                    TEMAN CERITA HARI INI
                  </p>
                  <Link
                    to="/cats"
                    className="flex items-center gap-1 text-[11px] text-[#7b8e6e] hover:text-[#284f3d]"
                  >
                    <Plus size={12} />
                    Tambah kucing
                  </Link>
                </div>
                {cats.length ? (
                  <div
                    role="group"
                    aria-labelledby="cat-selection-label"
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    {cats.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={selectedCatId === cat.id}
                        onClick={() => {
                          setSelectedCatId(cat.id);
                          setGeneralChat(false);
                        }}
                        className={`flex min-w-0 items-center gap-3 rounded-2xl border px-3 py-2 text-left text-sm ${
                          selectedCatId === cat.id
                            ? "border-[#98ad86] bg-[#e7eddf] text-[#365531]"
                            : "border-[#e3e7db] bg-[#fffefa] text-[#7a8471] hover:border-[#b6c3aa]"
                        }`}
                      >
                        <span
                          className={`flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl ${
                            selectedCatId === cat.id ? "bg-[#d7e2cb]" : "bg-[#f0f1e9]"
                          }`}
                        >
                          {cat.photoUrl ? (
                            <img src={cat.photoUrl} alt="" className="size-full object-cover" />
                          ) : (
                            <Cat size={20} strokeWidth={1.5} aria-hidden="true" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 break-words">{cat.name}</span>
                        {selectedCatId === cat.id && (
                          <Check size={16} className="shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                ) : catsLoading ? (
                  <p role="status" className="text-xs text-[#737a70]">
                    Memuat profil kucing...
                  </p>
                ) : onRetryCats ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#737a70]">
                    <p role="alert">Profil kucing gagal dimuat.</p>
                    <button type="button" className="font-medium underline" onClick={onRetryCats}>
                      Coba lagi
                    </button>
                  </div>
                ) : (
                  <p className="text-xs leading-6 text-[#8a9280]">
                    Belum ada teman kecil di sini.{" "}
                    <Link
                      to="/cats"
                      className="font-medium text-[#527047] underline underline-offset-4"
                    >
                      Tambahkan profil kucingmu
                    </Link>{" "}
                    untuk memulai.
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-pressed={generalChat}
                onClick={() => {
                  setSelectedCatId(null);
                  setGeneralChat(true);
                }}
                className={`mt-3 rounded-xl border px-4 py-3 text-sm text-[#52684a] ${generalChat ? "border-[#98ad86] bg-[#e7eddf]" : "border-[#e3e7db] bg-[#fffefa]"}`}
              >
                Tanya kesehatan umum tanpa profil kucing
              </button>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {topics.map((topic) => (
                  <button
                    key={topic.title}
                    disabled={!canChat}
                    onClick={() =>
                      setSuggestion((prev) => ({
                        text: topic.text,
                        key: prev.key + 1,
                      }))
                    }
                    className="flex items-center gap-2.5 rounded-xl border border-[#e8ebe1] bg-white px-3 py-3 text-left text-[11px] leading-5 text-[#77836b] hover:border-[#b6c3aa] hover:bg-[#f7f9f1] disabled:opacity-45"
                  >
                    <topic.icon size={15} className={`shrink-0 ${topic.color}`} />
                    <span>{topic.title}</span>
                    <ArrowUpRight size={12} className="ml-auto shrink-0 opacity-50" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-[720px] py-7 sm:py-10">
              <div className="mb-8 flex items-center justify-between gap-3 border-b border-[#eceee6] pb-4">
                <div className="flex min-w-0 items-center gap-2 text-xs text-[#89917f]">
                  <PawPrint size={14} />
                  <span className="truncate">
                    {selectedCat ? `Bersama ${selectedCat.name}` : "Riwayat percakapan"}
                  </span>
                </div>
                <button
                  onClick={() => selectChat(null)}
                  disabled={busy}
                  className="shrink-0 text-[11px] text-[#7b8e6e] hover:text-[#284f3d] disabled:opacity-50"
                >
                  Ganti kucing →
                </button>
              </div>
              {active.catId !== null && !selectedCat && (
                <p className="mb-6 rounded-xl bg-[#f7f0e5] px-4 py-3 text-xs leading-6 text-[#9a805b]">
                  Profil kucing tidak tersedia. Riwayat ini tetap bisa dibaca; mulai chat baru untuk
                  melanjutkan.
                </p>
              )}
              {history.isPending && <p role="status">Memuat riwayat chat...</p>}
              {history.isError && (
                <div role="alert" className="mb-4 text-sm">
                  Riwayat chat gagal dimuat.{" "}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => void history.refetch()}
                  >
                    Coba lagi
                  </button>
                </div>
              )}
              {activeMessages?.map((message) => (
                <div key={message.id} className="mb-7 sm:mb-9">
                  {message.role === "user" ? (
                    <div className="ml-auto max-w-[88%] rounded-[22px] rounded-br-md bg-[#eaf0e2] px-5 py-3.5 text-sm leading-7 break-words whitespace-pre-wrap text-[#41573a]">
                      {message.text}
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 sm:gap-4">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-xl bg-[#f0f3e9] text-[#7b8e6e]">
                        <PawPrint size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="mb-2 text-[11px] font-medium text-[#8a9580]">AnabulCare</p>
                        <ToolActivity
                          parts={message.parts}
                          waiting={
                            Boolean(pendingInteraction) && activeMessages?.at(-1)?.id === message.id
                          }
                        />
                        {message.text && (
                          <p className="text-sm leading-7 break-words whitespace-pre-wrap text-[#46523f]">
                            {message.text}
                          </p>
                        )}
                        {message.result && <ChatResult result={message.result} />}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {savedScreening &&
                !activeMessages?.some(
                  (message) => message.result?.message === savedScreening.message,
                ) && (
                  <section className="mb-7 rounded-2xl border border-[#e3e7de] p-4">
                    <h2 className="text-sm font-semibold">Hasil skrining tersimpan</h2>
                    <ChatResult result={savedScreening} showMessage />
                  </section>
                )}
              {pendingInteraction && (
                <ChatQuestions
                  key={pendingInteraction.id}
                  interaction={pendingInteraction}
                  disabled={!canChat || busy}
                  onAnswer={answer}
                />
              )}
              <div ref={bottom} />
            </div>
          )}
        </div>

        <div className="shrink-0 bg-[#fffefa] px-5 pt-3 pb-4 sm:px-8 sm:pb-5">
          <div className="mx-auto w-full max-w-[720px]">
            {busy && (
              <p role="status" className="mb-2 text-xs text-[#737a70]">
                Menunggu respons...
              </p>
            )}
            {pendingInteraction && (
              <p className="mb-2 text-xs text-[#737a70]">
                Lengkapi pertanyaan di atas. Jika ada gejala darurat baru, tulis langsung di bawah.
              </p>
            )}
            <ChatComposer
              key={suggestion.key}
              initialMessage={suggestion.text}
              onSend={send}
              disabled={!canChat || busy || Boolean(activeId && !history.data)}
              placeholder={
                selectedCat
                  ? `Ceritakan tentang ${selectedCat.name}...`
                  : canChat
                    ? "Tanya kesehatan kucing..."
                    : "Pilih kucingmu untuk mulai bercerita..."
              }
              catName={selectedCat?.name}
            />
            <p className="mt-3 text-center text-[10px] leading-5 text-[#9ba391]">
              Beta AI untuk edukasi dan skrining awal, bukan diagnosis. Konsultasikan dengan dokter
              hewan.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
