"use client";

import { useState, useEffect, useRef } from "react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Message { role: string; content: string; sources?: string[]; }
interface ChatSession { id: string; title: string; messages: Message[]; isPinned?: boolean; }

const colorThemes = {
  indigo: { bg: 'bg-indigo-600', hover: 'hover:bg-indigo-500', text: 'text-indigo-400', border: 'border-indigo-500', ring: 'focus:ring-indigo-500' },
  emerald: { bg: 'bg-emerald-600', hover: 'hover:bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-500', ring: 'focus:ring-emerald-500' },
  rose: { bg: 'bg-rose-600', hover: 'hover:bg-rose-500', text: 'text-rose-400', border: 'border-rose-500', ring: 'focus:ring-rose-500' },
  amber: { bg: 'bg-amber-600', hover: 'hover:bg-amber-500', text: 'text-amber-400', border: 'border-amber-500', ring: 'focus:ring-amber-500' },
  sky: { bg: 'bg-sky-600', hover: 'hover:bg-sky-500', text: 'text-sky-400', border: 'border-sky-500', ring: 'focus:ring-sky-500' },
  purple: { bg: 'bg-purple-600', hover: 'hover:bg-purple-500', text: 'text-purple-400', border: 'border-purple-500', ring: 'focus:ring-purple-500' },
};
type ThemeColor = keyof typeof colorThemes;

export default function Home() {
  const [currentView, setCurrentView] = useState<'chat' | 'settings'>('chat');
  const [settingsTab, setSettingsTab] = useState<'main' | 'account' | 'data'>('main');
  
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [uploadedDocs, setUploadedDocs] = useState<string[]>([]);
  
  const [themeColor, setThemeColor] = useState<ThemeColor>("indigo");
  const [isThemeEnabled, setIsThemeEnabled] = useState(true);
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [useThink, setUseThink] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Webcam States (ဒီနေရာမှာ တစ်ခါပဲ သတ်မှတ်ထားပါတယ်)
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const neutralTheme = { bg: 'bg-gray-700', hover: 'hover:bg-gray-600', text: 'text-gray-300', border: 'border-gray-600', ring: 'focus:ring-gray-500' };
  const currentTheme = isThemeEnabled ? colorThemes[themeColor] : neutralTheme;

  useEffect(() => {
    const savedChats = localStorage.getItem("upama_chats");
    if (savedChats) { try { setSessions(JSON.parse(savedChats)); } catch (e) {} }
    const savedTheme = localStorage.getItem("upama_theme") as ThemeColor;
    if (savedTheme && colorThemes[savedTheme]) setThemeColor(savedTheme);
    const savedBg = localStorage.getItem("upama_bg");
    if (savedBg) setBgImage(savedBg);
    const savedDocs = localStorage.getItem("upama_docs");
    if (savedDocs) { try { setUploadedDocs(JSON.parse(savedDocs)); } catch (e) {} }
    const savedUser = localStorage.getItem("upama_user");
    if (savedUser) { setIsLoggedIn(true); setUsername(savedUser); }
    
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US'; 

        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInput((prev) => prev + " " + transcript);
          setIsListening(false);
        };
        recognitionRef.current.onerror = (event: any) => {
          console.error("Mic Error:", event.error);
          setIsListening(false);
        };
        recognitionRef.current.onend = () => setIsListening(false);
      }
    }
  }, []);

  useEffect(() => {
    if (sessions.length > 0) localStorage.setItem("upama_chats", JSON.stringify(sessions));
    localStorage.setItem("upama_theme", themeColor);
    if (bgImage) localStorage.setItem("upama_bg", bgImage); else localStorage.removeItem("upama_bg");
    localStorage.setItem("upama_docs", JSON.stringify(uploadedDocs));
  }, [sessions, themeColor, bgImage, uploadedDocs]);

  useEffect(() => {
    if (currentView === 'chat') messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, currentView]);

  const closeMenu = () => setActiveMenuId(null);

  const toggleListening = async () => {
    if (!recognitionRef.current) {
        alert("သင့်ဘရောက်ဇာက Voice Recognition ကို မပံ့ပိုးပါဘူး။ Google Chrome ကို သုံးကြည့်ပါ။");
        return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        setInput(""); 
        recognitionRef.current.start();
        setIsListening(true);
      } catch (error) {
        alert("အသံဖမ်းခွင့်ပြုချက် (Microphone Permission) ပြုလုပ်ပေးဖို့ လိုအပ်ပါတယ်။");
        setIsListening(false);
      }
    }
  };

  // Webcam ဖွင့်တဲ့ Function (တစ်ခုတည်း ရှိပါတယ်)
  const startCamera = async () => {
    setShowAttachMenu(false);
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) videoRef.current.srcObject = fallbackStream;
      } catch (fallbackErr) {
        alert("ကင်မရာကို ဖွင့်၍ မရပါ။ Browser Permission ကို စစ်ဆေးပါ။");
        setIsCameraOpen(false);
      }
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const base64String = canvas.toDataURL('image/jpeg');
        uploadBase64Image(base64String, "Webcam");
        stopCamera();
      }
    }
  };

  const uploadBase64Image = async (base64String: string, type: string) => {
    setUploading(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/documents/upload-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: base64String, collection_name: "upama_documents" }),
      });
      
      if (res.ok) {
        setMessages(prev => [...prev, { role: "assistant", content: `📸 ${type} ကို ဖတ်ပြီးပါပြီ။ ယခု မေးခွန်းမေးနိုင်ပါပြီ။` }]);
        setUploadedDocs(prev => [...prev, `[${type}] Image`]);
      } else {
        const data = await res.json();
        alert(data.detail || "ပုံဖတ်၍ မရပါ");
      }
    } catch (e) {
      alert("Network Error!");
    } finally {
      setUploading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        uploadBase64Image(reader.result as string, type);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLinkUpload = () => {
    const url = prompt("Website Link ထည့်ပါ (ဥပမာ - https://example.com):");
    if (url) {
      setUploading(true);
      fetch(`${API_URL}/api/v1/documents/upload-url?collection_name=upama_documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      }).then(async (res) => {
        if (res.ok) {
          setMessages(prev => [...prev, { role: "assistant", content: `လင့်ခ် "${url}" ကို ဖတ်ပြီးပါပြီ။` }]);
          setUploadedDocs(prev => [...prev, url]);
        } else {
          const data = await res.json();
          alert(data.detail || "လင့်ခ် ဖတ်၍ မရပါ");
        }
      }).finally(() => {
        setUploading(false);
        setShowAttachMenu(false);
      });
    } else {
      setShowAttachMenu(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    const endpoint = isSignUp ? "/api/v1/auth/register" : "/api/v1/auth/login";
    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        if (isSignUp) {
          alert("အကောင့်အသစ် ဖွင့်ပြီးပါပြီ။ ယခု Log In ပြန်ဝင်ပါ။");
          setIsSignUp(false);
        } else {
          setIsLoggedIn(true);
          localStorage.setItem("upama_user", username);
          setPassword("");
          setSettingsTab('main');
        }
      } else {
        alert(data.detail || "တစ်ခုခု မှားယွင်းနေပါတယ်");
      }
    } catch (error) { alert("Network Error"); }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername("");
    localStorage.removeItem("upama_user");
    setSettingsTab('main');
  };

  const exportChatHistory = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sessions, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "upama_chat_history.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const createNewChat = () => { setCurrentSessionId(null); setMessages([]); setCurrentView('chat'); };
  const loadChat = (id: string) => {
    const session = sessions.find(s => s.id === id);
    if (session) { setCurrentSessionId(id); setMessages(session.messages); setCurrentView('chat'); }
  };
  
  const deleteChat = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) { setCurrentSessionId(null); setMessages([]); }
    setActiveMenuId(null);
  };

  const renameChat = (e: React.MouseEvent, id: string, oldTitle: string) => {
    e.stopPropagation();
    const newTitle = prompt("Chat အမည်အသစ် ထည့်ပါ -", oldTitle);
    if (newTitle && newTitle.trim() !== "") {
      setSessions(prev => prev.map(s => s.id === id ? { ...s, title: newTitle } : s));
    }
    setActiveMenuId(null);
  };

  const togglePinChat = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSessions(prev => prev.map(s => s.id === id ? { ...s, isPinned: !s.isPinned } : s));
    setActiveMenuId(null);
  };

  const sortedSessions = [...sessions].sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));

  const updateSession = (newMessages: Message[]) => {
    if (!currentSessionId) {
      const newId = Date.now().toString();
      setSessions(prev => [{ id: newId, title: newMessages[0].content.substring(0, 25) + "...", messages: newMessages }, ...prev]);
      setCurrentSessionId(newId);
    } else {
      setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: newMessages } : s));
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userMessage: Message = { role: "user", content: input };
    const updatedMessages = [...messages, userMessage];
    setMessages([...updatedMessages, { role: "assistant", content: "" }]);
    updateSession([...updatedMessages, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/chat/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input, session_id: "default", collection_name: "upama_documents", use_think: useThink, use_search: useSearch }),
      });
      if (!response.body) throw new Error("No response body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let botText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n")) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              if (parsed.text) {
                botText += parsed.text;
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
      updateSession([...updatedMessages, { role: "assistant", content: botText }]);
    } catch (error) {
      setMessages([...updatedMessages, { role: "assistant", content: "Error connecting to server." }]);
    } finally { setLoading(false); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_URL}/api/v1/documents/upload`, { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      if (!uploadedDocs.includes(file.name)) setUploadedDocs(prev => [...prev, file.name]);
      setMessages(prev => [...prev, { role: "assistant", content: `ဖိုင် "${file.name}" ကို အောင်မြင်စွာ တင်ပြီးပါပြီ။` }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: "assistant", content: "ဖိုင်တင်၍ မရပါ။" }]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteDoc = async (filename: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/documents/${filename}`, { method: 'DELETE' });
      if (res.ok) setUploadedDocs(prev => prev.filter(doc => doc !== filename));
      else alert("ဖိုင်ဖျက်ရန် မအောင်မြင်ပါ");
    } catch (error) { alert("Network Error!"); }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 overflow-hidden relative">
      
      {/* Webcam Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[200] p-4">
          <div className="bg-gray-800 p-4 md:p-6 rounded-2xl flex flex-col items-center gap-4 shadow-2xl border border-gray-700 w-[95%] max-w-[450px]">
            <h3 className="text-xl font-bold">📷 ဓာတ်ပုံရိုက်ရန်</h3>
            <div className="relative w-full aspect-[4/3] bg-black rounded-xl overflow-hidden border border-gray-600">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <div className="flex w-full gap-3 mt-2">
              <button onClick={capturePhoto} className={`flex-1 py-3 ${currentTheme.bg} text-white rounded-lg font-medium hover:brightness-110`}>
                ရိုက်မယ် (Capture)
              </button>
              <button onClick={stopCamera} className="flex-1 py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-500">
                ပိတ်မယ် (Cancel)
              </button>
            </div>
          </div>
        </div>
      )}

      {activeMenuId && (
        <div className="fixed inset-0 z-40" onClick={closeMenu}></div>
      )}

      <aside className={`bg-gray-950 border-r border-gray-800 flex flex-col transition-all duration-300 z-50 ${isSidebarOpen ? 'w-72' : 'w-0 overflow-hidden border-r-0'}`}>
        <div className="p-4 border-b border-gray-800 flex justify-between items-center whitespace-nowrap">
          <span className="font-semibold text-gray-300">Upama AI</span>
        </div>
        
        <div className="p-4 border-b border-gray-800 space-y-2">
          <button onClick={createNewChat} className={`w-full flex items-center justify-center gap-2 ${currentTheme.bg} ${currentTheme.hover} text-white py-2 px-4 rounded-lg transition-colors font-medium text-sm`}>
            <span>+</span> Chat အသစ်
          </button>
          <button onClick={() => { setCurrentView('settings'); setSettingsTab('main'); }} className={`w-full flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-200 py-2 px-4 rounded-lg transition-colors font-medium text-sm`}>
            ⚙️ ဆက်တင် (Settings)
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
          <p className="text-xs text-gray-500 font-semibold mb-2 px-2 uppercase tracking-wider">Chat မှတ်တမ်းများ</p>
          
          {sortedSessions.map(s => (
            <div key={s.id} className="relative group">
              <button 
                onClick={() => loadChat(s.id)} 
                className={`w-full text-left truncate pl-3 pr-8 py-2 rounded-md text-sm transition-colors ${currentSessionId === s.id ? `bg-gray-800 ${currentTheme.text} font-medium` : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'}`}
              >
                {s.isPinned ? "📌 " : "💬 "} {s.title}
              </button>
              
              <button 
                onClick={(e) => { e.stopPropagation(); setActiveMenuId(activeMenuId === s.id ? null : s.id); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1 rounded opacity-100"
              >
                ⋯
              </button>

              {activeMenuId === s.id && (
                <div className="absolute right-0 top-10 w-40 bg-gray-800 border border-gray-700 rounded-xl shadow-lg z-[100] overflow-hidden text-sm">
                  <button onClick={(e) => renameChat(e, s.id, s.title)} className="w-full text-left px-4 py-2.5 hover:bg-gray-700 flex items-center gap-2 text-gray-200">
                    ✏️ Rename
                  </button>
                  <button onClick={(e) => togglePinChat(e, s.id)} className="w-full text-left px-4 py-2.5 hover:bg-gray-700 flex items-center gap-2 text-gray-200">
                    📌 {s.isPinned ? "Unpin" : "Pin"}
                  </button>
                  <button onClick={(e) => deleteChat(e, s.id)} className="w-full text-left px-4 py-2.5 hover:bg-red-900/30 text-red-400 flex items-center gap-2 border-t border-gray-700">
                    🗑️ Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-800">
          <div className="flex justify-between items-center mb-3">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">တင်ထားသော ဖိုင်များ</p>
            <button onClick={() => fileInputRef.current?.click()} className="text-gray-400 hover:text-white bg-gray-800 rounded-full w-6 h-6 flex items-center justify-center transition-colors" title="ဖိုင်အသစ်တင်မယ်">+</button>
          </div>
          <ul className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
            {uploadedDocs.length === 0 && <li className="text-xs text-gray-500 italic">ဖိုင်မရှိသေးပါ</li>}
            {uploadedDocs.map((doc, idx) => (
              <li key={idx} className="flex justify-between items-center bg-gray-900 p-2 rounded border border-gray-800 group">
                <span className="text-xs text-gray-300 truncate w-4/5" title={doc}>📄 {doc}</span>
                <button onClick={() => handleDeleteDoc(doc)} className="text-red-500 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-400" title="ဖျက်မယ်">✕</button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-full relative">
        {bgImage && <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{ backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />}

        <header className="bg-gray-800 border-b border-gray-700 p-4 flex items-center gap-3 shadow-sm z-10 relative">
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 transition-colors" title="Toggle Sidebar">☰</button>
          <h1 className={`text-lg font-bold ${currentTheme.text} flex items-center gap-2`}><span className="text-xl">📜</span> ဥပမာ (Upama)</h1>
        </header>

        {currentView === 'settings' && (
          <main className="flex-1 overflow-y-auto p-6 relative z-10">
            <div className="max-w-2xl mx-auto space-y-6">
              
              <div className="flex items-center gap-3 border-b border-gray-700 pb-2">
                {settingsTab !== 'main' && (
                  <button onClick={() => setSettingsTab('main')} className="p-2 bg-gray-800 rounded-full hover:bg-gray-700 text-white">←</button>
                )}
                <h2 className="text-xl font-bold">
                  {settingsTab === 'main' && "Settings"}
                  {settingsTab === 'account' && "Account Settings"}
                  {settingsTab === 'data' && "Data Controls"}
                </h2>
              </div>

              {settingsTab === 'main' && (
                <>
                  <div className="space-y-2">
                    <h3 className="text-sm text-gray-400 font-semibold uppercase">Profile</h3>
                    <div className="bg-gray-800 rounded-2xl p-2">
                      <button onClick={() => setSettingsTab('account')} className="w-full p-4 flex justify-between items-center hover:bg-gray-700/50 rounded-xl transition">
                        <div className="flex items-center gap-3"><span className="text-xl">👤</span> Account settings</div>
                        <span className="text-gray-500">›</span>
                      </button>
                      <button onClick={() => setSettingsTab('data')} className="w-full p-4 flex justify-between items-center hover:bg-gray-700/50 rounded-xl transition">
                        <div className="flex items-center gap-3"><span className="text-xl">🗄️</span> Data controls</div>
                        <span className="text-gray-500">›</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm text-gray-400 font-semibold uppercase">App</h3>
                    <div className="bg-gray-800 rounded-2xl p-2">
                      <div className="p-4 flex justify-between items-center">
                        <div className="flex items-center gap-3"><span className="text-xl">🌐</span> Language</div>
                        <span className="text-gray-400 text-sm">Burmese / English</span>
                      </div>
                      
                      <div className="p-4 border-t border-gray-700/50 flex justify-between items-center">
                        <div className="flex items-center gap-3"><span className="text-xl">🎨</span> Enable Theme Customization</div>
                        <button 
                          onClick={() => setIsThemeEnabled(!isThemeEnabled)}
                          className={`w-12 h-6 rounded-full transition-colors relative ${isThemeEnabled ? currentTheme.bg : 'bg-gray-600'}`}
                        >
                          <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${isThemeEnabled ? 'left-7' : 'left-1'}`}></span>
                        </button>
                      </div>

                      {isThemeEnabled && (
                        <div className="p-4 border-t border-gray-700/50">
                          <div className="flex gap-2 mb-3">
                            {(Object.keys(colorThemes) as ThemeColor[]).map((color) => (
                              <button key={color} onClick={() => setThemeColor(color)} className={`w-8 h-8 rounded-full ${colorThemes[color].bg} ${themeColor === color ? 'ring-2 ring-white' : 'opacity-70'}`} />
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <input type="file" accept="image/*" className="hidden" ref={bgInputRef} onChange={(e) => {
                                const file = e.target.files?.[0]; if (!file) return;
                                const reader = new FileReader(); reader.onloadend = () => setBgImage(reader.result as string); reader.readAsDataURL(file);
                            }} />
                            <button onClick={() => bgInputRef.current?.click()} className="flex-1 bg-gray-900 hover:bg-gray-700 border border-gray-700 text-xs py-2 rounded-md">Background ပုံရွေးမယ်</button>
                            {bgImage && <button onClick={() => setBgImage(null)} className="bg-red-900/50 hover:bg-red-800 text-red-200 border border-red-800 text-xs py-2 px-3 rounded-md">ဖျက်မယ်</button>}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {settingsTab === 'account' && (
                <div className="bg-gray-800 rounded-2xl p-6">
                  {isLoggedIn ? (
                    <div className="space-y-4 text-center">
                      <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto text-2xl">👤</div>
                      <h3 className="text-lg font-bold">{username}</h3>
                      <p className="text-sm text-gray-400">Logged in successfully</p>
                      <button onClick={handleLogout} className="mt-4 px-6 py-2 bg-red-900/50 text-red-400 border border-red-800 rounded-lg hover:bg-red-800 transition-colors">
                        🚪 Log out
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleAuth} className="space-y-4 max-w-sm mx-auto">
                      <h3 className="text-xl font-bold text-center mb-4">{isSignUp ? "Create an Account" : "Welcome Back"}</h3>
                      <div>
                        <label className="block text-sm mb-1 text-gray-300">Username</label>
                        <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" required />
                      </div>
                      <div>
                        <label className="block text-sm mb-1 text-gray-300">Password</label>
                        <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" required />
                      </div>
                      <button type="submit" className={`w-full ${currentTheme.bg} text-white py-3 rounded-lg font-medium mt-4`}>
                        {isSignUp ? "Sign Up" : "Log In"}
                      </button>
                      <p className="text-xs text-center text-gray-400 mt-4 cursor-pointer hover:text-white" onClick={() => setIsSignUp(!isSignUp)}>
                        {isSignUp ? "Already have an account? Log In" : "Don't have an account? Sign Up"}
                      </p>
                    </form>
                  )}
                </div>
              )}

              {settingsTab === 'data' && (
                <div className="bg-gray-800 rounded-2xl p-6 space-y-4">
                  <p className="text-sm text-gray-400 mb-4">Manage your chat data. You can export your entire chat history to a JSON file.</p>
                  <button onClick={exportChatHistory} className="w-full flex justify-between items-center p-4 bg-gray-900 hover:bg-gray-700 border border-gray-700 rounded-xl transition">
                    <div className="flex items-center gap-3"><span className="text-xl">📤</span> Export Chat History</div>
                    <span className="text-xs text-indigo-400 bg-indigo-900/50 px-2 py-1 rounded">Download JSON</span>
                  </button>
                </div>
              )}
            </div>
          </main>
        )}

        {currentView === 'chat' && (
          <>
            <main className="flex-1 overflow-y-auto overflow-x-hidden p-6 space-y-4 custom-scrollbar relative z-10">
           {messages.map((msg, idx) => (
              <div key={idx} className={`relative group max-w-[85%] p-4 rounded-2xl shadow-sm ${msg.role === "user" ? `ml-auto ${currentTheme.bg} text-white border ${currentTheme.border}` : "mr-auto bg-gray-800/90 backdrop-blur-sm text-gray-100 border border-gray-600"}`}>
                <div className={`break-words ${msg.role === "user" ? "text-right" : "text-left"}`}>
                  {msg.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ p: ({node, ...props}) => <p className="mb-2 last:mb-0 break-words" {...props} />, strong: ({node, ...props}) => <strong className={`font-bold ${currentTheme.text}`} {...props} /> }}>{msg.content}</ReactMarkdown>
                  ) : ( msg.content )}
                </div>

                {/* Copy နဲ့ Share ခလုတ်များ (AI ဖြေတဲ့အခါမှပဲ ပြမယ်) */}
                {msg.role === "assistant" && msg.content && (
                  <div className="flex gap-2 mt-3 pt-2 border-t border-gray-600/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(msg.content);
                        alert("စာသားကို Copy ကူးပြီးပါပြီ။");
                      }}
                      className="text-xs flex items-center gap-1 text-gray-400 hover:text-white bg-gray-700/50 hover:bg-gray-600 px-2 py-1 rounded transition-colors"
                    >
                      📋 Copy
                    </button>
                    <button 
                      onClick={async () => {
                        if (navigator.share) {
                          try {
                            await navigator.share({
                              title: 'Upama AI',
                              text: msg.content,
                            });
                          } catch (error) {
                            console.log('Share canceled', error);
                          }
                        } else {
                          navigator.clipboard.writeText(msg.content);
                          alert("ဤစက်ပစ္စည်းတွင် Share မရပါ။ စာသားကို Copy ကူးပေးလိုက်ပါသည်။");
                        }
                      }}
                      className="text-xs flex items-center gap-1 text-gray-400 hover:text-white bg-gray-700/50 hover:bg-gray-600 px-2 py-1 rounded transition-colors"
                    >
                      📤 Share
                    </button>
                  </div>
                )}
              </div>
            ))}

              {loading && <div className="mr-auto p-4 text-gray-300 text-sm animate-pulse bg-gray-800/50 rounded-xl inline-block backdrop-blur-sm">Thinking...</div>}
              <div ref={messagesEndRef} />
            </main>

            <form onSubmit={sendMessage} className="p-4 bg-gray-900 border-t border-gray-700 z-10 relative">
              <div className="flex gap-3 max-w-4xl mx-auto items-center relative">
                
                {showAttachMenu && (
                  <div className="absolute bottom-16 left-0 bg-gray-800 border border-gray-600 rounded-2xl p-3 shadow-xl flex gap-3 z-50">
                    
                    {/* Camera Button (Webcam Modal ဖွင့်မယ်) */}
                    <button type="button" onClick={startCamera} className="flex flex-col items-center gap-1 text-gray-300 hover:text-white transition-colors bg-gray-700 p-3 rounded-xl w-20">
                      <span className="text-xl">📷</span><span className="text-xs">Camera</span>
                    </button>

                    {/* Photo Button */}
                    <label className="flex flex-col items-center gap-1 text-gray-300 hover:text-white transition-colors bg-gray-700 p-3 rounded-xl w-20 cursor-pointer">
                      <span className="text-xl">🖼️</span><span className="text-xs">Photo</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { handleImageUpload(e, "Photo"); setShowAttachMenu(false); }} />
                    </label>

                    {/* Document Button */}
                    <button type="button" onClick={() => { fileInputRef.current?.click(); setShowAttachMenu(false); }} className="flex flex-col items-center gap-1 text-gray-300 hover:text-white transition-colors bg-gray-700 p-3 rounded-xl w-20">
                      <span className="text-xl">📄</span><span className="text-xs">Document</span>
                    </button>

                    {/* Link Button */}
                    <button type="button" onClick={handleLinkUpload} className="flex flex-col items-center gap-1 text-gray-300 hover:text-white transition-colors bg-gray-700 p-3 rounded-xl w-20">
                      <span className="text-xl">🔗</span><span className="text-xs">Link</span>
                    </button>
                    
                  </div>
                )}

                <input type="file" accept=".pdf,.docx" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                
                <button type="button" onClick={() => setShowAttachMenu(!showAttachMenu)} disabled={uploading || loading} className="p-3 rounded-xl bg-gray-800 border border-gray-600 hover:bg-gray-700 transition-colors disabled:opacity-50">
                  {uploading ? "⏳" : "📎"}
                </button>
                
                <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={isListening ? "Listening..." : "Type your question..."} className={`flex-1 px-5 py-3 rounded-xl border border-gray-600 bg-gray-800 focus:outline-none focus:ring-2 ${currentTheme.ring} text-gray-100 placeholder-gray-400 transition-all`} disabled={loading || uploading} />
                
                <button type="button" onClick={toggleListening} className={`p-3 rounded-xl border transition-colors ${isListening ? 'bg-red-500/20 border-red-500 text-red-500 animate-pulse' : 'bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700'}`}>
                  🎙️
                </button>

                <div className="flex flex-col gap-1">
                  <button type="button" onClick={() => setUseThink(!useThink)} className={`px-3 py-1.5 rounded-t-lg text-xs font-medium border flex items-center gap-1 transition-colors ${useThink ? `${currentTheme.bg} text-white border-transparent` : 'bg-gray-800 text-gray-400 border-gray-600 hover:text-gray-200'}`}>🧠 Think</button>
                  <button type="button" onClick={() => setUseSearch(!useSearch)} className={`px-3 py-1.5 rounded-b-lg text-xs font-medium border flex items-center gap-1 transition-colors ${useSearch ? `${currentTheme.bg} text-white border-transparent` : 'bg-gray-800 text-gray-400 border-gray-600 hover:text-gray-200'}`}>🌐 Search</button>
                </div>

                <button type="submit" disabled={loading || uploading || !input.trim()} className={`px-6 py-3 rounded-xl font-medium transition-all disabled:opacity-50 ${loading || uploading || !input.trim() ? "bg-gray-600 text-gray-400 cursor-not-allowed" : `${currentTheme.bg} text-white ${currentTheme.hover} shadow-lg`}`}>
                  Send
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
