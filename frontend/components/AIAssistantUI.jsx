"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import ChatPane from "./ChatPane";
import DomainSelector from "./DomainSelector";
import SimulationSelector from "./SimulationSelector";
import { Nodebar } from "./Nodebar";
import { INITIAL_TEMPLATES, INITIAL_FOLDERS } from "./mockData";

export default function AIAssistantUI() {
  // Dark mode is always on — no theme toggle
  useEffect(() => {
    try {
      document.documentElement.classList.add("dark");
      document.documentElement.setAttribute("data-theme", "dark");
      document.documentElement.style.colorScheme = "dark";
    } catch {}
  }, []);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState({
    pinned: true,
    recent: false,
    folders: true,
    templates: true,
  });
  useEffect(() => {
    try {
      const raw = localStorage.getItem("sidebar-collapsed");
      if (raw) setCollapsed(JSON.parse(raw));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("sidebar-collapsed", JSON.stringify(collapsed));
    } catch {}
  }, [collapsed]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sidebar-collapsed-state");
      if (saved) setSidebarCollapsed(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "sidebar-collapsed-state",
        JSON.stringify(sidebarCollapsed),
      );
    } catch {}
  }, [sidebarCollapsed]);

  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [templates, setTemplates] = useState(INITIAL_TEMPLATES);
  const [folders, setFolders] = useState(INITIAL_FOLDERS);

  const [query, setQuery] = useState("");
  const searchRef = useRef(null);

  const [isThinking, setIsThinking] = useState(false);
  const [thinkingConvId, setThinkingConvId] = useState(null);

  const [domainSelectorOpen, setDomainSelectorOpen] = useState(false);
  const [simulationSelectorOpen, setSimulationSelectorOpen] = useState(false);
  const [backendError, setBackendError] = useState(null);
  const [nodebarOpen, setNodebarOpen] = useState(false);
  const [pendingConfidence, setPendingConfidence] = useState("95%");

  // Load conversations from backend on mount
  useEffect(() => {
    async function loadConversations() {
      try {
        const res = await fetch("/api/conversations");
        const data = await res.json();
        // Rebuild graphData + analysisHistory from persisted backend fields
        const convs = (Array.isArray(data) ? data : []).map((c) => {
          const analysisHistory = (c.analysisHistory || []).map((entry) => ({
            turn: entry.turn,
            uncertainty: entry.uncertainty ?? 1.0,
            mode: entry.mode ?? "inquiry",
            candidateCount: entry.candidate_count ?? 0,
            dbBCount: entry.db_b_count ?? 0,
            scoredDiseases: entry.scored_diseases || [],
            patientProfile: entry.patient_profile || {},
            confidenceInput: c.confidenceInput || "95%",
            alpha: entry.alpha,
            nominalCoverage: entry.nominal_coverage,
            qHat: entry.q_hat,
            dbBRawCount: entry.db_b_raw_count,
            dbBFilteredCount: entry.db_b_filtered_count,
          }));

          const graphData =
            c.scoredDiseases?.length > 0
              ? {
                  turn: c.turn,
                  uncertainty: c.uncertainty,
                  mode: c.mode,
                  candidateCount: c.candidateCount,
                  dbBCount: c.dbBCount,
                  scoredDiseases: c.scoredDiseases,
                  patientProfile: c.patientProfile || {},
                  confidenceInput: c.confidenceInput || "95%",
                  analysisHistory,
                }
              : null;
          return { ...c, graphData };
        });
        if (convs.length > 0) {
          setConversations(convs);
          setSelectedId(convs[0].id);
        } else {
          // No existing sessions — auto-create a general one
          await initializeChat(null, "95%");
        }
      } catch (err) {
        console.warn("Backend unavailable, falling back to local mode:", err);
        setBackendError("Backend unavailable — running in local mode.");
        const id = Math.random().toString(36).slice(2);
        const item = {
          id,
          title: "New Chat",
          updatedAt: new Date().toISOString(),
          messageCount: 0,
          preview: "Say hello to start...",
          pinned: false,
          folder: "Work Projects",
          messages: [],
          domain: null,
        };
        setConversations([item]);
        setSelectedId(id);
      }
    }
    loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        createNewChat();
      }
      if (!e.metaKey && !e.ctrlKey && e.key === "/") {
        const tag = document.activeElement?.tagName?.toLowerCase();
        if (tag !== "input" && tag !== "textarea") {
          e.preventDefault();
          searchRef.current?.focus();
        }
      }
      if (e.key === "Escape" && sidebarOpen) setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen, conversations]);

  const filtered = useMemo(() => {
    if (!query.trim()) return conversations;
    const q = query.toLowerCase();
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.preview.toLowerCase().includes(q),
    );
  }, [conversations, query]);

  const pinned = filtered
    .filter((c) => c.pinned)
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  const recent = filtered
    .filter((c) => !c.pinned)
    .sort(
      (a, b) =>
        new Date(b.updatedAt || 0).getTime() -
        new Date(a.updatedAt || 0).getTime(),
    )
    .slice(0, 10);

  const folderCounts = React.useMemo(() => {
    const map = Object.fromEntries(folders.map((f) => [f.name, 0]));
    for (const c of conversations)
      if (map[c.folder] != null) map[c.folder] += 1;
    return map;
  }, [conversations, folders]);

  async function togglePin(id) {
    let newPinned;
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        newPinned = !c.pinned;
        return { ...c, pinned: newPinned };
      }),
    );
    try {
      await fetch("/api/conversations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, pinned: newPinned }),
      });
    } catch {
      // Backend unavailable
    }
  }

  async function renameConversation(id, title) {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c)),
    );
    try {
      await fetch("/api/conversations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, title }),
      });
    } catch {
      // Backend unavailable
    }
  }

  async function deleteConversation(id) {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
    }
    try {
      await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
      });
    } catch {
      // Backend unavailable
    }
  }

  async function initializeChat(domain, confidence) {
    const id = Math.random().toString(36).slice(2);
    try {
      await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: id, domain, confidence_input: confidence }),
      });
    } catch {
      // Backend unavailable — continue with local-only chat
    }
    const item = {
      id,
      title: "New Chat",
      updatedAt: new Date().toISOString(),
      messageCount: 0,
      preview: "Say hello to start...",
      pinned: false,
      folder: "Work Projects",
      messages: [],
      domain,
      confidenceInput: confidence,
    };
    setConversations((prev) => [item, ...prev]);
    setSelectedId(id);
    setSidebarOpen(false);
  }

  function createNewChat() {
    setDomainSelectorOpen(true);
  }

  function handleDomainSelect(domain, confidence) {
    setDomainSelectorOpen(false);
    initializeChat(domain, confidence);
  }

  function handleDomainCancel() {
    setDomainSelectorOpen(false);
  }

  function openSimulationMode() {
    setSimulationSelectorOpen(true);
  }

  function handleSimulationCancel() {
    setSimulationSelectorOpen(false);
  }

  async function handleSimulationSelect(disease, domain) {
    setSimulationSelectorOpen(false);
    const id = Math.random().toString(36).slice(2);

    // Create optimistic conversation immediately so UI shows up right away
    const optimisticItem = {
      id,
      title: `Simulating: ${disease}...`,
      updatedAt: new Date().toISOString(),
      messageCount: 0,
      preview: `Simulated ${disease} patient`,
      pinned: false,
      folder: "Work Projects",
      messages: [],
      domain: domain || null,
      confidenceInput: "95%",
      graphData: null,
    };
    setConversations((prev) => [optimisticItem, ...prev]);
    setSelectedId(id);
    setIsThinking(true);
    setThinkingConvId(id);

    try {
      const res = await fetch("/api/simulate/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: id,
          disease,
          domain,
          confidence_input: "95%",
          persona: "accurate",
          max_turns: 6,
        }),
      });

      if (!res.ok) {
        throw new Error(`Simulation failed: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop(); // keep incomplete chunk

        for (const event of events) {
          if (!event.trim()) continue;
          const lines = event.split("\n");
          let eventType = "message";
          let data = "";
          for (const line of lines) {
            if (line.startsWith("event: ")) eventType = line.slice(7);
            if (line.startsWith("data: ")) data += line.slice(6);
          }
          if (!data) continue;
          const payload = JSON.parse(data);

          if (eventType === "patient") {
            const userMsg = {
              id: Math.random().toString(36).slice(2),
              role: "user",
              content: payload.message,
              createdAt: new Date().toISOString(),
            };
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== id) return c;
                const msgs = [...(c.messages || []), userMsg];
                return {
                  ...c,
                  messages: msgs,
                  updatedAt: new Date().toISOString(),
                  messageCount: msgs.length,
                  preview: payload.message.slice(0, 80),
                };
              }),
            );
          } else if (eventType === "doctor") {
            const asstMsg = {
              id: Math.random().toString(36).slice(2),
              role: "assistant",
              content: payload.response,
              thinking: payload.thinking,
              createdAt: new Date().toISOString(),
            };

            const newTurn = payload.scored_diseases?.length
              ? {
                  turn: payload.turn,
                  uncertainty: payload.uncertainty,
                  mode: payload.mode,
                  candidateCount: payload.candidate_count,
                  dbBCount: payload.db_b_count,
                  scoredDiseases: payload.scored_diseases,
                  patientProfile: payload.patient_profile || {},
                  confidenceInput: payload.confidence_input || "95%",
                  alpha: payload.alpha,
                  nominalCoverage: payload.nominal_coverage,
                  qHat: payload.q_hat,
                  dbBRawCount: payload.db_b_raw_count,
                  dbBFilteredCount: payload.db_b_filtered_count,
                }
              : null;

            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== id) return c;
                const msgs = [...(c.messages || []), asstMsg];
                const prevHistory = c.graphData?.analysisHistory || [];
                const graphData = newTurn
                  ? {
                      ...newTurn,
                      analysisHistory: [...prevHistory, newTurn],
                    }
                  : c.graphData;
                return {
                  ...c,
                  messages: msgs,
                  updatedAt: new Date().toISOString(),
                  messageCount: msgs.length,
                  preview: asstMsg.content.slice(0, 80),
                  tokensTotal: payload.tokens_total,
                  tokensInput: payload.tokens_input,
                  tokensOutput: payload.tokens_output,
                  graphData,
                };
              }),
            );
          } else if (eventType === "done") {
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== id) return c;

                const analysisHistory = (payload.analysisHistory || []).map((entry) => ({
                  turn: entry.turn,
                  uncertainty: entry.uncertainty ?? 1.0,
                  mode: entry.mode ?? "inquiry",
                  candidateCount: entry.candidate_count ?? 0,
                  dbBCount: entry.db_b_count ?? 0,
                  scoredDiseases: entry.scored_diseases || [],
                  patientProfile: entry.patient_profile || {},
                  confidenceInput: payload.confidenceInput || "95%",
                }));

                const graphData = payload.scoredDiseases?.length > 0
                  ? {
                      turn: payload.turn,
                      uncertainty: payload.uncertainty,
                      mode: payload.mode,
                      candidateCount: payload.candidateCount,
                      dbBCount: payload.dbBCount,
                      scoredDiseases: payload.scoredDiseases,
                      patientProfile: payload.patientProfile || {},
                      confidenceInput: payload.confidenceInput || "95%",
                      analysisHistory,
                    }
                  : null;

                return {
                  ...c,
                  title: payload.title || `Sim: ${disease}`,
                  updatedAt: payload.updatedAt || new Date().toISOString(),
                  messageCount: payload.messageCount || c.messages?.length || 0,
                  preview: payload.preview || `Simulated ${disease} patient`,
                  domain: payload.domain || domain,
                  confidenceInput: payload.confidenceInput || "95%",
                  tokensTotal: payload.tokensTotal || 0,
                  tokensInput: payload.tokensInput || 0,
                  tokensOutput: payload.tokensOutput || 0,
                  graphData,
                };
              }),
            );
          }
        }
      }
    } catch (err) {
      console.error("Simulation error:", err);
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          return {
            ...c,
            title: `Sim failed: ${disease}`,
            preview: "Simulation failed. Please try again.",
          };
        }),
      );
    } finally {
      setIsThinking(false);
      setThinkingConvId(null);
    }
  }

  function createFolder() {
    const name = prompt("Folder name");
    if (!name) return;
    if (folders.some((f) => f.name.toLowerCase() === name.toLowerCase()))
      return alert("Folder already exists.");
    setFolders((prev) => [
      ...prev,
      { id: Math.random().toString(36).slice(2), name },
    ]);
  }

  async function sendMessage(convId, content) {
    if (!content.trim()) return;
    const now = new Date().toISOString();
    const userMsg = {
      id: Math.random().toString(36).slice(2),
      role: "user",
      content,
      createdAt: now,
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c;
        const msgs = [...(c.messages || []), userMsg];
        return {
          ...c,
          messages: msgs,
          updatedAt: now,
          messageCount: msgs.length,
          preview: content.slice(0, 80),
        };
      }),
    );

    setIsThinking(true);
    setThinkingConvId(convId);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: convId, message: content }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Backend error");
      }

      const asstMsg = {
        id: Math.random().toString(36).slice(2),
        role: "assistant",
        content: data.response,
        thinking: data.thinking,
        createdAt: new Date().toISOString(),
      };

      // Build graph data payload for the sidebar
      const newTurn = data.scored_diseases?.length
        ? {
            turn: data.turn,
            uncertainty: data.uncertainty,
            mode: data.mode,
            candidateCount: data.candidate_count,
            dbBCount: data.db_b_count,
            scoredDiseases: data.scored_diseases,
            patientProfile: data.patient_profile || {},
            confidenceInput: data.confidence_input || "95%",
            alpha: data.alpha,
            nominalCoverage: data.nominal_coverage,
            qHat: data.q_hat,
            dbBRawCount: data.db_b_raw_count,
            dbBFilteredCount: data.db_b_filtered_count,
          }
        : null;

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          const msgs = [...(c.messages || []), asstMsg];
          const prevHistory = c.graphData?.analysisHistory || [];
          const graphData = newTurn
            ? {
                ...newTurn,
                analysisHistory: [...prevHistory, newTurn],
              }
            : c.graphData;
          return {
            ...c,
            messages: msgs,
            updatedAt: new Date().toISOString(),
            messageCount: msgs.length,
            preview: asstMsg.content.slice(0, 80),
            tokensTotal: data.tokens_total,
            tokensInput: data.tokens_input,
            tokensOutput: data.tokens_output,
            graphData,
          };
        }),
      );
    } catch (err) {
      console.error("Chat error:", err);
      const errorMsg = {
        id: Math.random().toString(36).slice(2),
        role: "assistant",
        content:
          "I apologize, I'm having trouble processing that right now. Could you try rephrasing your question?",
        createdAt: new Date().toISOString(),
      };
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          const msgs = [...(c.messages || []), errorMsg];
          return {
            ...c,
            messages: msgs,
            updatedAt: new Date().toISOString(),
            messageCount: msgs.length,
            preview: errorMsg.content.slice(0, 80),
          };
        }),
      );
    } finally {
      setIsThinking(false);
      setThinkingConvId(null);
    }
  }

  function editMessage(convId, messageId, newContent) {
    const now = new Date().toISOString();
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c;
        const msgs = (c.messages || []).map((m) =>
          m.id === messageId ? { ...m, content: newContent, editedAt: now } : m,
        );
        return {
          ...c,
          messages: msgs,
          preview: msgs[msgs.length - 1]?.content?.slice(0, 80) || c.preview,
        };
      }),
    );
  }

  function resendMessage(convId, messageId) {
    const conv = conversations.find((c) => c.id === convId);
    const msg = conv?.messages?.find((m) => m.id === messageId);
    if (!msg) return;
    sendMessage(convId, msg.content);
  }

  function pauseThinking() {
    setIsThinking(false);
    setThinkingConvId(null);
  }

  function handleUseTemplate(template) {
    if (composerRef.current) {
      composerRef.current.insertTemplate(template.content);
    }
  }

  const composerRef = useRef(null);

  const selected = conversations.find((c) => c.id === selectedId) || null;

  return (
    <div className="h-screen w-full bg-stone-900 text-stone-100">
      <div className="flex h-screen w-full gap-2 py-2 pl-2">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          sidebarCollapsed={sidebarCollapsed}
          setSidebarCollapsed={setSidebarCollapsed}
          conversations={conversations}
          pinned={pinned}
          recent={recent}
          folders={folders}
          folderCounts={folderCounts}
          selectedId={selectedId}
          onSelect={(id) => setSelectedId(id)}
          togglePin={togglePin}
          onDelete={deleteConversation}
          onRename={renameConversation}
          query={query}
          setQuery={setQuery}
          searchRef={searchRef}
          createFolder={createFolder}
          createNewChat={createNewChat}
          onSimulationMode={openSimulationMode}
          templates={templates}
          setTemplates={setTemplates}
          onUseTemplate={handleUseTemplate}
        />

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-stone-500 bg-stone-950 shadow-sm relative">
          {backendError && (
            <div className="absolute top-0 left-0 right-0 z-10 bg-amber-900/80 text-amber-100 text-xs px-4 py-2 text-center">
              {backendError}
            </div>
          )}
          <Header
            sidebarCollapsed={sidebarCollapsed}
            setSidebarOpen={setSidebarOpen}
            domain={selected?.domain}
            confidenceInput={selected?.confidenceInput}
          />
          <ChatPane
            ref={composerRef}
            conversation={selected}
            onSend={(content) => selected && sendMessage(selected.id, content)}
            onEditMessage={(messageId, newContent) =>
              selected && editMessage(selected.id, messageId, newContent)
            }
            onResendMessage={(messageId) =>
              selected && resendMessage(selected.id, messageId)
            }
            isThinking={isThinking && thinkingConvId === selected?.id}
            onPauseThinking={pauseThinking}
          />
        </main>

        <Nodebar
          open={nodebarOpen}
          onToggle={() => setNodebarOpen(!nodebarOpen)}
          graphData={selected?.graphData || null}
        />
      </div>

      <DomainSelector
        open={domainSelectorOpen}
        onSelect={handleDomainSelect}
        onCancel={handleDomainCancel}
      />
      <SimulationSelector
        open={simulationSelectorOpen}
        onSelect={handleSimulationSelect}
        onCancel={handleSimulationCancel}
      />
    </div>
  );
}
