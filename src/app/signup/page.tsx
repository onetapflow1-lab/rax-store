"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Account created! Check your email to confirm your account.");
  }

  return (
    <main style={{
      minHeight: "80vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "30px 20px",
      background: "#f7f7f7",
    }}>
      <form onSubmit={handleSignup} style={{
        width: "100%",
        maxWidth: "420px",
        background: "white",
        padding: "40px",
        borderRadius: "12px",
        boxShadow: "0 5px 25px rgba(0,0,0,0.08)",
      }}>
        <h1 style={{
          fontSize: "32px",
          fontWeight: "800",
          textAlign: "center",
          letterSpacing: "3px",
        }}>
          RA-X
        </h1>

        <h2 style={{ textAlign: "center", marginTop: "20px" }}>
          Create Account
        </h2>

        <p style={{ textAlign: "center", color: "#777", marginBottom: "25px" }}>
          Join the RA-X community
        </p>

        <label>Full Name</label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          style={inputStyle}
        />

        <label>Email Address</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          style={inputStyle}
        />

        <label>Password</label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Create a password"
          style={inputStyle}
        />

        {message && (
          <p style={{ color: "#333", fontSize: "14px" }}>
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "14px",
            marginTop: "20px",
            background: "#111",
            color: "white",
            border: "none",
            borderRadius: "6px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          {loading ? "Creating Account..." : "CREATE ACCOUNT"}
        </button>

        <p style={{ textAlign: "center", marginTop: "25px" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "#111", fontWeight: "bold" }}>
            Login
          </Link>
        </p>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "13px",
  marginTop: "8px",
  marginBottom: "20px",
  border: "1px solid #ddd",
  borderRadius: "6px",
  boxSizing: "border-box",
  fontSize: "15px",
};