
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signup } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function SignupPage() {
  const router = useRouter();

  const { user, token, loading, saveAuth } = useAuth();

useEffect(() => {
  if (!loading && token) {
    router.replace("/");
  }
}, [loading, token, router]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [_, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await signup(name, email, password);
      saveAuth(data);
      router.push("/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-950 px-4">
      <form
        onSubmit={handleSignup}
        className="w-full max-w-md rounded-2xl border border-gray-800 bg-gray-900 p-8 space-y-5"
      >
        <h1 className="text-3xl font-bold text-white">
          Create account
        </h1>

        <p className="text-gray-400">
          Start chatting with your PDFs.
        </p>

        {error && (
          <p className="text-red-400 text-sm">{error}</p>
        )}

        <input
          required
          placeholder="Full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg bg-gray-800 p-3 text-white outline-none"
        />

        <input
          required
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg bg-gray-800 p-3 text-white outline-none"
        />

        <input
          required
          type="password"
          minLength={8}
          placeholder="Password (minimum 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg bg-gray-800 p-3 text-white outline-none"
        />

        <button
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Sign up"}
        </button>

        <p className="text-center text-sm text-gray-400">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-400">
            Login
          </Link>
        </p>
      </form>
    </main>
  );
}
