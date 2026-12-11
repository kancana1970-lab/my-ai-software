"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Message {
  role: string;
  content: string;
  sources?: string[];
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/api/v1/chat/`, {
        message: input,
        session_id: "default",
        collection_name: "upama_documents",
      });
      const botMessage: Message = { 
        role: "assistant", 
        content: response.data.answer,
        sources: response.data.sources 
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error: any) {
      const errorMessage: Message = {
        role: "assistant",
        content: error.response?.data?.detail || "Sorry, something went wrong.",
      };
      setMessages((prev) => [...prev, errorMessage]);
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
      await axios.post(`${API_URL}/api/v1/documents/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      
      const successMessage: Message = {
        role: "assistant",
        content: `ဖိုင် "${file.name}" ကို အောင်မြင်စွာ တင်ပြီးပါပြီ။ ယခု မေးခွန်းများ စတင်မေးနိုင်ပါပြီ။`
      };
      setMessages((prev) => [...prev, successMessage]);
    } catch (error) {
      const errorMessage: Message = {
        role: "assistant",
        content: "ဖိုင်တင်၍ မရပါ။ ထပ်မံကြိုးစားပါ။"
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-100">
      <header className="bg-gray-800 border-b border-gray-700 p-4 flex flex-col gap-1 shadow-sm z-10">
        <h1 className="text-lg font-bold text-indigo-400 flex items-center gap-2">
          <span className="text-xl">📜</span> ဥပမာ (Upama)
        </h1>
        <p className="text-xs text-gray-400">
          Myanmar Language Q&A Chatbot with RAG
        </p>
      </header>

      <main className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <p className="text-sm">Start a conversation by typing a question below.</p>
            <p className="text-xs mt-1 opacity-60">Or upload a PDF/DOCX file first.</p>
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
            
            {/* Sources ပြသခြင်း */}
            {msg.role === "assistant" && msg.sources && msg.sources.length > 0 && (
              <div className="mt-3 pt-2 border-t border-gray-600 text-xs text-gray-400">
                <span className="font-semibold">Sources:</span> {msg.sources.join(", ")}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="mr-auto max-w-[85%] p-4 rounded-2xl bg-gray-700 border border-gray-600 flex items-center gap-3">
            <span className="text-gray-400 text-sm font-medium">Thinking</span>
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"> </span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}> </span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}> </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      <form onSubmit={sendMessage} className="p-4 bg-gray-900 border-t border-gray-700 z-10">
        <div className="flex gap-2 max-w-3xl mx-auto items-center">
          
          {/* File Upload Button */}
          <input
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || loading}
            className="p-3 rounded-xl bg-gray-800 border border-gray-600 hover:bg-gray-700 transition-colors disabled:opacity-50"
            title="Upload PDF or DOCX"
          >
            {uploading ? "⏳" : "📎"}
          </button>

          {/* Chat Input */}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question..."
            className="flex-1 px-5 py-3 rounded-xl border border-gray-600 bg-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-100 placeholder-gray-400 transition-all"
            disabled={loading || uploading}
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={loading || uploading || !input.trim()}
            className={`px-6 py-3 rounded-xl font-medium transition-all disabled:opacity-50 ${
              loading || uploading || !input.trim()
                ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg"
            }`}
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}