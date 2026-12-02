"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

import {
  UploadCloud,
  FileText,
  Send,
  Plus,
  MessageSquare,
  Trash2,
  Loader2,
  Bot,
  User,
  BookOpen,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";
import { askQuestion, uploadPDF, getDocuments } from "@/lib/api";

type Document = {
  file_id: string;
  filename: string;
  total_pages: number;
  total_chunks: number;
};

type Source = {
  page: number;
  content: string;
};

type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

export default function Home() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeDoc, setActiveDoc] = useState<Document | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const router = useRouter();
  const { user, token, loading, logout } = useAuth();

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!loading && !token) {
      router.replace("/login");
    }
  }, [loading, token, router]);

  useEffect(() => {
    if (!loading && token) {
      getDocuments()
        .then(setDocuments)
        .catch((error) => {
          console.error(error);
          setError("Could not load documents.");
        });
    }
  }, [loading, token]);

  useEffect(() => {
    const loadDocuments = async () => {
      try {
        const savedDocuments = await getDocuments();
        setDocuments(savedDocuments);
      } catch (error) {
        console.error("Failed to load documents:", error);
        setError("Could not load saved documents.");
      }
    };

    loadDocuments();
  }, []);

  // Upload PDF
  const handleUpload = async (file?: File) => {
    if (!file) return;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please upload a PDF file.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const data = await uploadPDF(file);

      const newDoc: Document = {
        file_id: data.file_id,
        filename: data.filename,
        total_pages: data.total_pages,
        total_chunks: data.total_chunks,
      };

      setDocuments((prev) => [...prev, newDoc]);
      setActiveDoc(newDoc);
      setMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Ask question
  const handleSend = async () => {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || !activeDoc || sending) return;

    const userMessage: Message = {
      role: "user",
      content: trimmedQuestion,
    };

    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setSending(true);
    setError("");

    try {
      const data = await askQuestion(activeDoc.file_id, trimmedQuestion);

      const assistantMessage: Message = {
        role: "assistant",
        content: data.answer,
        sources: data.sources || [],
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  // Select document
  const selectDocument = (doc: Document) => {
    setActiveDoc(doc);
    setMessages([]);
    setError("");
  };

  // Remove document from current UI
  const deleteDocument = (fileId: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.file_id !== fileId));

    if (activeDoc?.file_id === fileId) {
      setActiveDoc(null);
      setMessages([]);
    }
  };

  if (loading || !token) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
        Loading AskMyPDF...
      </div>
    );
  }

  return (
    <main className="flex h-screen overflow-hidden bg-[#f8fafc] text-slate-900">
      {/* SIDEBAR */}
      <aside
        className={`${
          sidebarOpen ? "w-72" : "w-0"
        } flex-shrink-0 overflow-hidden border-r border-slate-200 bg-white transition-all duration-300`}
      >
        <div className="flex h-full w-72 flex-col p-4">
          <div className="mb-8 flex items-center gap-3 px-2">
            <div className="rounded-xl bg-blue-600 p-2 text-white">
              <BookOpen size={22} />
            </div>

            <div>
              <h1 className="text-lg font-bold">AskMyPDF</h1>
              <p className="text-xs text-slate-500">AI Document Assistant</p>
            </div>
          </div>

          <button
            onClick={() => {
              setActiveDoc(null);
              setMessages([]);
              setError("");
            }}
            className="mb-5 flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={18} />
            New Chat
          </button>

          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Your Documents
            </h2>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              title="Upload PDF"
            >
              <Plus size={18} />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            hidden
            onChange={(e) => handleUpload(e.target.files?.[0])}
          />

          <div className="flex-1 space-y-2 overflow-y-auto">
            {documents.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center">
                <FileText className="mx-auto mb-2 text-slate-400" size={25} />
                <p className="text-xs text-slate-500">
                  No documents uploaded yet.
                </p>
              </div>
            )}

            {documents.map((doc) => (
              <div
                key={doc.file_id}
                className={`group flex items-center gap-2 rounded-xl border p-3 ${
                  activeDoc?.file_id === doc.file_id
                    ? "border-blue-200 bg-blue-50"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <button
                  onClick={() => selectDocument(doc)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <FileText className="flex-shrink-0 text-blue-600" size={20} />

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {doc.filename}
                    </p>
                    <p className="text-xs text-slate-500">
                      {doc.total_pages} pages
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => deleteDocument(doc.file_id)}
                  className="rounded-lg p-1.5 text-slate-400 opacity-0 hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                  title="Remove document"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 border-t border-gray-800 p-4">
            <div className="h-9 w-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">
                {user?.name}
              </p>
              <p className="text-gray-400 text-xs truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="text-gray-400 px-4 py-2 text-white cursor-pointer bg-blue-700 hover:bg-blue-900 text-sm"
          >
            Logout
          </button>

          <div className="border-t border-slate-200 pt-4">
            <p className="text-xs text-slate-400">
              Powered by LangChain + Groq
            </p>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="flex min-w-0 flex-1 flex-col">
        {/* HEADER */}
        <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg p-2 hover:bg-slate-100"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={20} />
              ) : (
                <PanelLeft size={20} />
              )}
            </button>

            <div>
              <h2 className="text-sm font-semibold">
                {activeDoc?.filename || "New Conversation"}
              </h2>
              <p className="text-xs text-slate-500">
                {activeDoc
                  ? `${activeDoc.total_pages} pages · ${activeDoc.total_chunks} chunks`
                  : "Upload a PDF to get started"}
              </p>
            </div>
          </div>

          <div className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
            AI Assistant
          </div>
        </header>

        {/* CHAT AREA */}
        <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-8">
          <div className="mx-auto max-w-3xl space-y-8">
            {/* EMPTY STATE */}
            {!activeDoc && (
              <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
                <div className="mb-6 rounded-3xl bg-blue-100 p-5 text-blue-600">
                  <BookOpen size={42} />
                </div>

                <h1 className="mb-3 text-3xl font-bold tracking-tight">
                  Chat with your PDFs
                </h1>

                <p className="mb-8 max-w-md text-sm leading-6 text-slate-500">
                  Upload your documents and ask questions. Get AI-powered
                  answers with relevant source pages.
                </p>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-blue-300 bg-white px-8 py-6 hover:border-blue-500 hover:bg-blue-50 disabled:opacity-50"
                >
                  {uploading ? (
                    <Loader2 className="animate-spin text-blue-600" />
                  ) : (
                    <UploadCloud className="text-blue-600" size={26} />
                  )}

                  <div className="text-left">
                    <p className="text-sm font-semibold">
                      {uploading ? "Processing PDF..." : "Upload your PDF"}
                    </p>
                    <p className="text-xs text-slate-500">
                      PDF files up to 20 MB
                    </p>
                  </div>
                </button>
              </div>
            )}

            {/* DOCUMENT READY */}
            {activeDoc && messages.length === 0 && (
              <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
                <div className="mb-4 rounded-2xl bg-blue-100 p-4 text-blue-600">
                  <MessageSquare size={32} />
                </div>

                <h2 className="text-xl font-bold">Your document is ready!</h2>

                <p className="mt-2 text-sm text-slate-500">
                  Ask anything about {activeDoc.filename}
                </p>

                <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
                  {[
                    "Summarize this document",
                    "What are the main topics?",
                    "Find important names and records",
                    "Explain this document",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => setQuestion(suggestion)}
                      className="rounded-xl border border-slate-200 bg-white p-4 text-left text-sm hover:border-blue-300 hover:bg-blue-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* MESSAGES */}
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 ${
                  message.role === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${
                    message.role === "user"
                      ? "bg-slate-800 text-white"
                      : "bg-blue-600 text-white"
                  }`}
                >
                  {message.role === "user" ? (
                    <User size={17} />
                  ) : (
                    <Bot size={19} />
                  )}
                </div>

                <div
                  className={`max-w-[85%] rounded-2xl p-4 ${
                    message.role === "user"
                      ? "bg-blue-600 text-white"
                      : "border border-slate-200 bg-white"
                  }`}
                >
                  {message.role === "user" ? (
                    <p className="whitespace-pre-wrap text-sm leading-7">
                      {message.content}
                    </p>
                  ) : (
                    <>
                      <div className="prose prose-sm max-w-none prose-headings:text-slate-900 prose-p:text-slate-700 prose-li:text-slate-700">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>

                      {/* {message.sources && message.sources.length > 0 && (
                        <div className="mt-5 border-t border-slate-200 pt-4">
                          <p className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-600">
                            <BookOpen size={15} />
                            SOURCES
                          </p>

                          <div className="space-y-2">
                            {message.sources.map((source, i) => (
                              <div
                                key={i}
                                className="rounded-lg bg-slate-50 p-3"
                              >
                                <p className="mb-1 text-xs font-semibold text-blue-700">
                                  Page {source.page}
                                </p>
                                <p className="text-xs leading-5 text-slate-600">
                                  {source.content}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )} */}
                    </>
                  )}
                </div>
              </div>
            ))}

            {/* LOADING */}
            {sending && (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white">
                  <Bot size={19} />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                  <Loader2 size={16} className="animate-spin" />
                  Thinking...
                </div>
              </div>
            )}

            {/* ERROR */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}
          </div>
        </div>

        {/* MESSAGE INPUT */}
        <div className="flex-shrink-0 bg-[#f8fafc] px-4 pb-5 pt-2 sm:px-8">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-end gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm focus-within:border-blue-300">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                disabled={!activeDoc || sending}
                placeholder={
                  activeDoc
                    ? "Ask anything about your PDF..."
                    : "Upload a PDF to start chatting..."
                }
                rows={1}
                className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
              />

              <button
                onClick={handleSend}
                disabled={!activeDoc || !question.trim() || sending}
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                title="Send message"
              >
                <Send size={18} />
              </button>
            </div>

            <p className="mt-3 text-center text-xs text-slate-400">
              AI responses can contain mistakes. Verify important information
              against the original PDF.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
