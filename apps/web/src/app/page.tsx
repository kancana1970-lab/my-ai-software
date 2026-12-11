"use client";

import { useState, useEffect, useRef } from "react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Message {
  role: string;
  content: string;
  sources?: string[];
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
}

export default function Home() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("upama_chats");
    if (saved) {
      try { setSessions(JSON.parse(saved)); } catch (e) {}
    }
  }, []);

  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem("upama_chats", JSON.stringify(sessions));
    }
  }, [sessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const createNewChat = () => {
    setCurrentSessionId(null);
    setMessages([]);
  };

  const loadChat = (id: string) => {
    const session = sessions.find(s => s.id === id);
    if (session) {
      setCurrentSessionId(id);
      setMessages(session.messages);
    }
  };

  const updateSession = (newMessages: Message[]) => {
    if (!currentSessionId) {
      const newId = Date.now().toString();
      const newSession = {
        id: newId,
        title: newMessages[0].content.substring(0, 25) + "...",
        messages: newMessages
      };
      setSessions(prev => [newSession, ...prev]);
      setCurrentSessionId(newId);
    } else {
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          return { ...s, messages: newMessages };
        }
        return s;
      }));
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: "user", content: input };
    const updatedMessages = [...messages, userMessage];
    
    // UI မှာ user message နဲ့ bot message အလွတ်ကို အရင်ပြမယ်
    setMessages([...updatedMessages, { role: "assistant", content: "" }]);
    updateSession([...updatedMessages, { role: "assistant", content: "" }]);
    
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/chat/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input,
          session_id: "default",
          collection_name: "upama_documents",
        }),
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let botText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              if (parsed.text) {
                botText += parsed.text;
                // Bot message ကို Update လုပ်မယ်
                setMessages(prev => {
                  const newMsgs = [...prev];
                  newMsgs[newMsgs.length - 1] = { role: "assistant", content: botText };
                  return newMsgs;
                });
              }
            } catch (e) {}
          }
        }
      }
      
      // Session ကို Update လုပ်မယ်
      const finalMessages = [...updatedMessages, { role: "assistant", content: botText }];
      updateSession(finalMessages);

    } catch (error) {
      setMessages([...updatedMessages, { role: "assistant", content: "Error connecting to server." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_URL}/api/v1/documents/upload`, {
        method: "POST",
        body: formData,
      });
      
      if (!res.ok) throw new Error("Upload failed");

      const successMessage: Message = {
        role: "assistant",
        content: `ဖိုင် "${file.name}" ကို အောင်မြင်စွာ တင်ပြီးပါပြီ။`
      };
      setMessages(prev => [...prev, successMessage]);
    } catch (error) {
      setMessages(prev => [...prev, { role: "assistant", content: "ဖိုင်တင်၍ မရပါ။" }]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-950 border-r border-gray-800 flex flex-col hidden md:flex">
        <div className="p-4 border-b border-gray-800">
          <button onClick={createNewChat} className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-2 px-4 rounded-lg transition-colors font-medium text-sm">
            <span>+</span> Chat အသစ်
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
          <p className="text-xs text-gray-500 font-semibold mb-2 px-2 uppercase tracking-wider">မှတ်တမ်းများ</p>
          {sessions.map(s => (
            <button key={s.id} onClick={() => loadChat(s.id)} className={`w-full text-left truncate px-3 py-2 rounded-md text-sm transition-colors ${currentSessionId === s.id ? 'bg-gray-800 text-indigo-400 font-medium' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'}`}>
              💬 {s.title}
            </button>
          ))}
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full relative">
        <header className="bg-gray-800 border-b border-gray-700 p-4 flex flex-col gap-1 shadow-sm z-10">
          <h1 className="text-lg font-bold text-indigo-400 flex items-center gap-2">
            <span className="text-xl">📜</span> ဥပမာ (Upama)
          </h1>
        </header>

        <main className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {messages.map((msg, idx) => (
            <div key={idx} className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${msg.role === "user" ? "ml-auto bg-indigo-600 text-white border border-indigo-500" : "mr-auto bg-gray-700 text-gray-100 border border-gray-600"}`}>
              <div className={`break-words ${msg.role === "user" ? "text-right" : "text-left"}`}>
                {msg.role === "assistant" ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />, strong: ({node, ...props}) => <strong className="font-bold text-indigo-300" {...props} /> }}>
                    {msg.content}
                  </ReactMarkdown>
                ) : ( msg.content )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="mr-auto p-4 text-gray-400 text-sm animate-pulse">Thinking...</div>
          )}
          <div ref={messagesEndRef} />
        </main>

        <form onSubmit={sendMessage} className="p-4 bg-gray-900 border-t border-gray-700 z-10">
          <div className="flex gap-2 max-w-4xl mx-auto items-center">
            <input type="file" accept=".pdf,.docx" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading || loading} className="p-3 rounded-xl bg-gray-800 border border-gray-600 hover:bg-gray-700 transition-colors disabled:opacity-50">
              {uploading ? "⏳" : "📎"}
            </button>
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your question..." className="flex-1 px-5 py-3 rounded-xl border border-gray-600 bg-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-100 placeholder-gray-400 transition-all" disabled={loading || uploading} />
            <button type="submit" disabled={loading || uploading || !input.trim()} className={`px-6 py-3 rounded-xl font-medium transition-all disabled:opacity-50 ${loading || uploading || !input.trim() ? "bg-gray-600 text-gray-400 cursor-not-allowed" : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg"}`}>
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
