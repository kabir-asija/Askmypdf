
"use client";

import { useState } from "react";
import { UploadCloud, FileText } from "lucide-react";

export default function FileUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleUpload = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Upload failed");
      }

      setMessage(
        `Success! ${data.total_pages} pages and ${data.total_chunks} chunks processed.`
      );

    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 space-y-5">
      <div className="border-2 border-dashed border-gray-300 rounded-2xl p-10 text-center">
        <UploadCloud className="mx-auto mb-4" size={40} />

        <h2 className="text-xl font-semibold">
          Upload your PDF
        </h2>

        <p className="text-sm text-gray-500 mt-2">
          Select a PDF file (maximum 20 MB)
        </p>

        <input
          type="file"
          accept=".pdf,application/pdf"
          className="mt-5 block w-full text-sm"
          onChange={(e) =>
            setFile(e.target.files?.[0] || null)
          }
        />

        {file && (
          <p className="mt-3 flex items-center justify-center gap-2 text-sm">
            <FileText size={16} />
            {file.name}
          </p>
        )}
      </div>

      <button
        onClick={handleUpload}
        disabled={!file || loading}
        className="w-full bg-black text-white rounded-xl py-3
        disabled:opacity-50 hover:bg-gray-800 transition"
      >
        {loading ? "Processing PDF..." : "Upload PDF"}
      </button>

      {message && (
        <p className="text-sm text-center">
          {message}
        </p>
      )}
    </div>
  );
}
