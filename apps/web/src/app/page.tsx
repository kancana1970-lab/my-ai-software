"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Home() {
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/api/v1/chat/`, {
        message: input,
        session_id: "default",
        collection_name: "upama_documents",
      });
      const botMessage = { role: "assistant", content: response.data.answer };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error: any) {
      const errorMessage = {
        role: "assistant",
        content: error.response?.data?.detail || "Sorry, something went wrong.",
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-100">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 p-4 flex flex-col gap-1 shadow-sm z-10">
        <h1 className="text-lg font-bold text-indigo-400 flex items-center gap-2">
          <span className="text-xl">📜</span> ဥပမာ (Upama)
        </h1>
        <p className="text-xs text-gray-400">
          Myanmar Language Q&A Chatbot with RAG
        </p>
      </header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto p-6 space-y-4 overflow-scroll custom-scrollbar">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <p className="text-sm">Start a conversation by typing a question below.</p>
            <p className="text-xs mt-1 opacity-60">Try asking something in Burmese or English.</p>
          </div>
        )}
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${
              msg.role === "user"
                ? "ml-auto bg-indigo-600 text-white border border-indigo-500"
                : "mr-auto bg-gray-700 text-gray-100 border border-gray-600"
            }`}
          >
            <div className={msg.role === "user" ? "text-right" : "text-left"}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="mr-auto max-w-[85%] p-4 rounded-2xl bg-gray-700 border border-gray-600 flex items-center gap-3">
            <span className="text-gray-400 text-sm font-medium">ဥပမာ</span>
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"> </span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}> </span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}> </span>
            </span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <form onSubmit={sendMessage} className="p-6 bg-gray-900 border-t border-gray-700 z-10">
        <div className="flex gap-3 max-w-xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question in Burmese or English..."
            className="flex-1 px-5 py-3 rounded-xl border border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-100 placeholder-gray-400 transition-all"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className={`px-6 py-3 rounded-xl font-medium transition-all disabled:opacity-50 ${
              loading || !input.trim()
                ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg"
            }`}
          >
            {loading ? "Thinking..." : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}