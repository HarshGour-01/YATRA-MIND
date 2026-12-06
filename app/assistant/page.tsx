"use client";

import { useCallback, useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { ArrowUp, Bookmark, Compass, Loader2, MapPinned, MessageSquare, Plus, Sparkles, Trash2, Wallet } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { BrandMark } from "@/components/brand-mark";

type Message = { id?: string; turn_id?: string; role: "user" | "assistant"; content: string };
type ConversationSummary = { id: string; title: string; updated_at: string };
type AccountUser = { id: string; name: string | null; email: string | null; provider: string };
type RetryTurn = { id: string; content: string; conversationId: string };

const suggestions = [
  "Plan a relaxed Jaipur weekend for two",
  "Help me split a ₹24,000 trip budget",
  "What should I consider for a family trip?",
  "Build a flexible three-day itinerary"
];

function errorText(body: unknown, fallback: string) {
  if (body && typeof body === "object" && "detail" in body && typeof body.detail === "string") return body.detail;
  if (body && typeof body === "object" && "error" in body && typeof body.error === "string") return body.error;
  return fallback;
}

export default function AssistantPage() {
  const { active, hydrated, trip } = useDemo();
  const [account, setAccount] = useState<AccountUser | null>(null);
  const [checkingAccount, setCheckingAccount] = useState(true);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [retryTurn, setRetryTurn] = useState<RetryTurn | null>(null);

  const loadConversationList = useCallback(async () => {
    const response = await fetch("/api/v1/conversations", { cache: "no-store" });
    if (!response.ok) throw new Error("Your saved conversations could not be loaded.");
    const body = await response.json() as { items?: ConversationSummary[] };
    setConversations(Array.isArray(body.items) ? body.items : []);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (active) {
      setAccount(null);
      setConversations([]);
      setConversationId(null);
      setMessages([]);
      setRetryTurn(null);
      setCheckingAccount(false);
      return;
    }
    let cancelled = false;
    async function checkAccount() {
      setCheckingAccount(true);
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (!response.ok) return;
        const body = await response.json() as { user?: AccountUser | null };
        if (!cancelled && body.user) {
          setAccount(body.user);
          const listResponse = await fetch("/api/v1/conversations", { cache: "no-store" });
          if (listResponse.ok) {
            const list = await listResponse.json() as { items?: ConversationSummary[] };
            const items = Array.isArray(list.items) ? list.items : [];
            if (!cancelled) {
              setConversations(items);
              if (items[0]) await openConversation(items[0].id, cancelled);
            }
          }
        }
      } catch {
        if (!cancelled) setNotice("Account services are unavailable. Please retry in a moment.");
      } finally {
        if (!cancelled) setCheckingAccount(false);
      }
    }
    void checkAccount();
    return () => { cancelled = true; };
  // `openConversation` is defined below as a stable callback and this effect only runs after demo hydration.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, active]);

  const openConversation = useCallback(async (id: string, cancelled = false) => {
    setBusy(false);
    setNotice("");
    setRetryTurn(null);
    try {
      const response = await fetch(`/api/v1/conversations/${id}`, { cache: "no-store" });
      const body = await response.json().catch(() => ({})) as { conversation?: { messages?: Message[] } };
      if (!response.ok) throw new Error(errorText(body, "That conversation could not be opened."));
      if (cancelled) return;
      setConversationId(id);
      setMessages(Array.isArray(body.conversation?.messages) ? body.conversation.messages : []);
    } catch (error) {
      if (!cancelled) setNotice(error instanceof Error ? error.message : "That conversation could not be opened.");
    }
  }, []);

  function newConversation() {
    setConversationId(null);
    setMessages([]);
    setNotice("");
    setRetryTurn(null);
    setInput("");
  }

  async function deleteConversation(id: string) {
    if (!window.confirm("Delete this saved conversation and its messages? This cannot be undone.")) return;
    setNotice("");
    try {
      const response = await fetch(`/api/v1/conversations/${id}`, { method: "DELETE" });
      const body = await response.json().catch(() => ({})) as { detail?: string };
      if (!response.ok) throw new Error(errorText(body, "This conversation could not be deleted."));
      setConversations((current) => current.filter((item) => item.id !== id));
      if (conversationId === id) newConversation();
      setNotice("Saved conversation deleted.");
      try { await loadConversationList(); }
      catch { setNotice("Conversation deleted; the saved chat list could not refresh. Reload to sync."); }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "This conversation could not be deleted.");
    }
  }

  async function demoSend(content: string) {
    const text = content.trim();
    if (!text || busy) return;
    setBusy(true);
    setNotice("");
    setMessages((current) => [...current, { role: "user", content: text }]);
    setInput("");
    await new Promise((resolve) => window.setTimeout(resolve, 280));
    setMessages((current) => [...current, {
      role: "assistant",
      content: `A sample starting point for ${trip.destination ?? "Jaipur"}: keep one main cultural stop, a local-food break, and unplanned time each day. Your illustrative group budget is ₹${(trip.budget ?? 24000).toLocaleString("en-IN")} for ${trip.travellers ?? 2} travellers. This is a static demo suggestion—not live research; confirm prices, opening hours, weather, safety and availability with official sources.`
    }]);
    setBusy(false);
  }

  async function send(content: string, retryExisting = false) {
    const text = content.trim();
    if (!text || busy) return;
    if (active) {
      await demoSend(text);
      return;
    }
    if (!account) {
      setNotice("Sign in with a Manus account to use private AI planning, or open the clearly labelled demo.");
      return;
    }

    setBusy(true);
    setNotice("");
    setInput("");
    setRetryTurn(null);
    try {
      let activeConversation = retryExisting && retryTurn?.content === text ? retryTurn.conversationId : conversationId;
      if (!activeConversation) {
        const created = await fetch("/api/v1/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "New conversation" })
        });
        const createBody = await created.json().catch(() => ({})) as { conversation?: { id: string }; detail?: string };
        if (!created.ok || !createBody.conversation?.id) throw new Error(errorText(createBody, "A new conversation could not be saved."));
        activeConversation = createBody.conversation.id;
        setConversationId(activeConversation);
      }

      const turnId = retryExisting && retryTurn?.content === text ? retryTurn.id : crypto.randomUUID();
      if (!retryExisting) setMessages((current) => [...current, { role: "user", content: text, turn_id: turnId }]);
      const response = await fetch(`/api/v1/conversations/${activeConversation}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ turn_id: turnId, content: text })
      });
      const body = await response.json().catch(() => ({})) as {
        assistant_message?: Message;
        detail?: string;
        source?: string;
        data_status?: string;
      };
      if (!response.ok || !body.assistant_message) {
        setRetryTurn({ id: turnId, content: text, conversationId: activeConversation });
        throw new Error(errorText(body, "The AI reply could not be completed."));
      }
      setMessages((current) => [...current, body.assistant_message!]);
      setNotice("AI guidance saved. No live travel-data search was used.");
      try { await loadConversationList(); }
      catch { setNotice("The reply was saved, but the chat list could not refresh. Reload to sync."); }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The AI reply could not be completed. Try again.");
      setInput(text);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(input);
    }
  }

  const title = active ? "Demo conversation" : conversationId ? conversations.find((item) => item.id === conversationId)?.title ?? "Travel planning" : "A fresh travel plan";

  return (
    <section className="page-wrap py-6 md:py-10">
      <div className="grid min-h-[650px] gap-4 lg:grid-cols-[220px_minmax(0,1fr)_240px]">
        <aside className="rounded-[22px] border border-line bg-white p-4">
          <div className="mb-4 flex items-center gap-2"><BrandMark compact /><span className="text-[11px] font-extrabold text-navy">YatraMind</span></div>
          <button onClick={newConversation} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3 text-xs font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50"><Plus size={14} /> New conversation</button>
          <p className="mt-6 text-[9px] font-extrabold uppercase tracking-[.15em] text-muted">Workspace</p>
          <div className="mt-2 space-y-1">
            <Link href="/my-trips" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[10px] font-bold text-muted hover:bg-cream"><Compass size={14} /> My trips</Link>
            <Link href="/explore" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[10px] font-bold text-muted hover:bg-cream"><Bookmark size={14} /> Discover places</Link>
            <Link href="/budget" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[10px] font-bold text-muted hover:bg-cream"><Wallet size={14} /> Trip budget</Link>
          </div>
          <div className="mt-6 flex items-center justify-between gap-2">
            <p className="text-[9px] font-extrabold uppercase tracking-[.15em] text-muted">Recent chats</p>
            {!active && account && <span className="rounded-full bg-teal-pale px-2 py-1 text-[8px] font-bold text-teal">SAVED</span>}
          </div>
          {active ? <p className="mt-3 rounded-lg bg-orange-pale/60 px-3 py-2 text-[9px] leading-4 text-[#805629]">Demo chat stays in this browser session.</p> : account ? (
            <div className="mt-2 space-y-1">
              {conversations.length ? conversations.map((item) => (
                <div key={item.id} className={`flex items-center gap-1 rounded-lg pr-1 ${conversationId === item.id ? "bg-teal-pale text-teal" : "text-muted hover:bg-cream"}`}>
                  <button onClick={() => void openConversation(item.id)} disabled={busy} className="flex min-w-0 flex-1 items-start gap-2 px-2 py-2.5 text-left text-[9px] font-semibold leading-4 disabled:cursor-not-allowed disabled:opacity-50">
                    <MessageSquare size={12} className="mt-0.5 shrink-0" /><span className="line-clamp-2">{item.title}</span>
                  </button>
                  <button type="button" aria-label={`Delete ${item.title}`} onClick={() => void deleteConversation(item.id)} disabled={busy} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted/70 hover:bg-white hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"><Trash2 size={12} /></button>
                </div>
              )) : <p className="px-2 py-2 text-[9px] leading-4 text-muted">Your saved chats will appear here.</p>}
            </div>
          ) : <p className="mt-3 rounded-lg bg-cream px-3 py-2 text-[9px] leading-4 text-muted">Sign in to save private chats, or start the demo.</p>}
        </aside>

        <div className="flex min-h-[650px] flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal text-white"><Sparkles size={17} /></span>
              <div className="min-w-0"><p className="truncate text-xs font-extrabold text-navy">YatraMind assistant</p><p className="truncate text-[9px] text-muted">{title}</p></div>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-[8px] font-extrabold tracking-[.12em] ${active ? "bg-orange-pale text-[#9a5c20]" : account ? "bg-teal-pale text-teal" : "bg-cream text-muted"}`}>
              {active ? "DEMO" : account ? "AI GUIDANCE" : checkingAccount ? "CHECKING" : "SIGN IN"}
            </span>
          </div>

          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-teal-pale text-teal"><Compass size={25} /></span>
              <p className="eyebrow mt-5">{active ? "Sample trip workspace" : "Thoughtful planning, without the guesswork"}</p>
              <h1 className="mt-2 max-w-xl text-2xl font-extrabold tracking-[-.04em] text-navy">{active ? `Where in ${trip.destination ?? "Jaipur"} should we start?` : "Where would you like to go next?"}</h1>
              <p className="mt-2 max-w-md text-xs leading-5 text-muted">{active ? "Try sample prompts; your edits stay in this browser." : account ? "Ask about trip ideas, a planning budget, or an itinerary. Replies are AI-generated guidance, not live destination research." : "Sign in to save private AI conversations, or try the anonymous sample experience."}</p>
              <div className="mt-6 flex max-w-lg flex-wrap justify-center gap-2">{suggestions.map((text) => <button key={text} onClick={() => void send(text)} className="rounded-full border border-line bg-cream/50 px-3 py-2 text-[10px] font-bold text-navy hover:border-teal/30">{text}</button>)}</div>
              {!account && !active && <div className="mt-6 flex flex-wrap justify-center gap-2"><Link href="/sign-in" className="button-primary">Sign in for AI planning</Link><Link href="/explore?demo=1" className="button-secondary">Try the demo</Link></div>}
            </div>
          ) : (
            <div className="flex-1 space-y-4 overflow-y-auto bg-[#fcfcf9] p-4 sm:p-6">
              {messages.map((item, index) => (
                <div key={item.id ?? `${item.turn_id ?? "message"}-${index}`} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-5 sm:max-w-[84%] ${item.role === "user" ? "rounded-br-sm bg-navy text-white" : "rounded-bl-sm border border-line bg-white text-navy"}`}>
                    {item.role === "assistant" && <p className="mb-2 text-[8px] font-extrabold uppercase tracking-[.12em] text-teal">{active ? "Sample · demo" : "AI guidance · not live-verified"}</p>}
                    {item.role === "assistant" ? <ReactMarkdown components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
                      ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
                      li: ({ children }) => <li>{children}</li>,
                      strong: ({ children }) => <strong className="font-extrabold">{children}</strong>,
                      h1: ({ children }) => <h3 className="mb-2 text-sm font-extrabold">{children}</h3>,
                      h2: ({ children }) => <h3 className="mb-2 text-sm font-extrabold">{children}</h3>,
                      h3: ({ children }) => <h3 className="mb-2 text-sm font-extrabold">{children}</h3>,
                      a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer" className="font-bold text-teal underline">{children}</a>
                    }}>{item.content}</ReactMarkdown> : <p className="whitespace-pre-wrap">{item.content}</p>}
                  </div>
                </div>
              ))}
              {busy && <div className="flex justify-start"><div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-[10px] text-muted"><Loader2 className="animate-spin" size={13} /> Thinking through your plan…</div></div>}
            </div>
          )}

          {notice && <p role="status" className="px-5 pb-2 text-[9px] leading-4 text-muted">{notice}</p>}
          {retryTurn && !active && <button onClick={() => void send(retryTurn.content, true)} disabled={busy} className="mx-4 mb-2 self-start rounded-lg border border-orange/40 px-3 py-2 text-[9px] font-bold text-[#805629] disabled:opacity-50">Retry saved message</button>}
          <form onSubmit={submit} className="flex items-end gap-2 border-t border-line p-3 sm:p-4">
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={onComposerKeyDown} rows={2} maxLength={3000} disabled={busy || (!account && !active)} placeholder={active ? "Ask for a sample trip idea…" : account ? "Describe the trip you have in mind…" : "Sign in to use private AI planning…"} className="min-h-[48px] flex-1 resize-none rounded-xl bg-cream/70 px-4 py-3 text-xs outline-none focus:ring-1 focus:ring-teal/40 disabled:opacity-60" />
            <button type="submit" aria-label="Send message" disabled={!input.trim() || busy || (!account && !active)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal text-white disabled:opacity-40">{busy ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={17} />}</button>
          </form>
          <p className="px-4 pb-3 text-[8px] leading-4 text-muted">{active ? "Demo replies are static sample content; no AI call is made." : account ? "AI uses project credits; up to 20 attempted replies per account/day. No live search. Don’t share passwords or card details." : "Your Manus sign-in creates a YatraMind profile. Demo remains anonymous and separate."}</p>
        </div>

        <aside className="space-y-4">
          <div className="rounded-[22px] bg-navy p-5 text-white">
            <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-[#a8e5dc]">{active ? "Current sample trip" : "Planning workspace"}</p>
            <h2 className="mt-2 text-xl font-extrabold">{active ? trip.destination ?? "Jaipur" : "Your next journey"}</h2>
            <p className="mt-1 text-[10px] leading-5 text-white/65">{active ? `${trip.travellers ?? 2} travellers · sample group budget ₹${(trip.budget ?? 24000).toLocaleString("en-IN")}` : account ? `Saved as ${account.name ?? "your account"}` : "Sign in to save ideas and build trips."}</p>
            <div className="mt-4 flex items-center gap-2 text-[10px] text-white/65"><MapPinned size={13} />{active ? "Dates and places are sample values" : "No live places or prices are queried"}</div>
            {!account && !active && <Link href="/sign-in" className="mt-4 inline-flex rounded-lg bg-white px-3 py-2 text-[9px] font-extrabold text-navy">Sign in / create profile</Link>}
            <div className="mt-4 rounded-xl bg-white/[.08] p-3 text-[9px] leading-4 text-white/65">AI suggestions can be wrong. Verify changing travel details with official sources before you book.</div>
          </div>
          <div className="rounded-[20px] border border-line bg-white p-4">
            <p className="text-xs font-extrabold text-navy">Ideas to explore</p>
            <Link href="/plan-trip" className="mt-3 block rounded-lg bg-cream/60 px-3 py-2.5 text-[9px] font-semibold text-muted hover:bg-teal-pale/60">Build a saved trip plan</Link>
            <Link href="/budget" className="mt-2 block rounded-lg bg-cream/60 px-3 py-2.5 text-[9px] font-semibold text-muted hover:bg-teal-pale/60">Break down a group budget</Link>
            <Link href="/explore" className="mt-2 block rounded-lg bg-cream/60 px-3 py-2.5 text-[9px] font-semibold text-muted hover:bg-teal-pale/60">Discover destinations</Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
