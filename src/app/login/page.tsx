"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (loginError || !data.user) {
        setError(loginError?.message || "Login failed.");
        setLoading(false);
        return;
      }

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (adminError) {
        await supabase.auth.signOut();
        setError("Unable to verify account permissions. Please try again.");
        setLoading(false);
        return;
      }

      if (admin) {
        await supabase.auth.signOut();
        setError("This is an admin account. Please use the Admin Login link below.");
        setLoading(false);
        return;
      }

      setLoading(false);
      router.replace("/");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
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
      <form onSubmit={handleLogin} style={{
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
          color: "#111",
        }}>
          RA-X
        </h1>

        <h2 style={{ textAlign: "center", marginTop: "20px" }}>
          Welcome Back
        </h2>

        <p style={{
          textAlign: "center",
          color: "#777",
          marginBottom: "30px",
        }}>
          Login to your RA-X account
        </p>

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
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          style={inputStyle}
        />

        {error && (
          <p style={{ color: "red", fontSize: "14px" }}>
            {error}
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
          {loading ? "Logging in..." : "LOGIN"}
        </button>

        <p style={{
          textAlign: "center",
          marginTop: "25px",
          color: "#555",
        }}>
          Don't have an account?{" "}
          <Link href="/signup" style={{
            color: "#111",
            fontWeight: "bold",
          }}>
            Sign Up
          </Link>
        </p>

        <p style={{
          textAlign: "center",
          marginTop: "16px",
        }}>
          <Link href="/admin/login" style={{
            color: "#777",
            fontSize: "13px",
            textDecoration: "underline",
          }}>
            Admin Login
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
