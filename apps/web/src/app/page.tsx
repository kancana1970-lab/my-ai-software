"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Home() {
  const [messages, setMessages] = useArrayState<{ role: string; content: string }>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
      });
      const botMessage = { role: "assistant", content: response.data.answer };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      const errorMessage = { role: "assistant", content: "Sorry, something went wrong." };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <header className="bg-indigo-600 text-white p-4 shadow">
        <h1 className="text-xl font-bold">ဥပမာ (Upama)</h1>
        <p className="text-sm opacity-90">Myanmar Language Q&A Chatbot</p>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-lg ${
              msg.role === "user"
                ? "bg-indigo-100 text-indigo-900 ml-auto max-w-[80%]"
                : "bg-white text-gray-900 mr-auto max-w-[80%] shadow"
            }`}
          >
            {msg.content}
          </div>
        ))}
        {loading && (
          <div className="p-3 rounded-lg bg-gray-100 text-gray-600 mr-auto max-w-[80%]">
            Typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      <form onSubmit={sendMessage} className="p-4 bg-white border-t">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="TYPE YOUR QUESTION IN BURMESE..."
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-6 py-2 rounded-lg bg-indigo-600 text-white disabled:bg-gray-300 focus:outline-none"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

// Helper hook for useState with array (avoid stale closures in this simple example)
function useArrayState<T>(initial: T[]) {
  const [state, setState] = useState<T[]>(initial);
  return [state, setState] as const;
}