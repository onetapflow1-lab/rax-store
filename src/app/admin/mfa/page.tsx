
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminSupabase as supabase } from "@/lib/supabase/admin-client";

export default function AdminMFA() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [qrCode, setQrCode] = useState("");
  const [factorId, setFactorId] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasFactor, setHasFactor] = useState(false);

  useEffect(() => {
    async function setup() {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        router.replace("/admin/login");
        return;
      }

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", auth.user.id)
        .maybeSingle();

      if (adminError || !admin) {
        router.replace("/");
        return;
      }

      const { data: factors, error } =
        await supabase.auth.mfa.listFactors();

      if (error) {
        setMessage(error.message);
        setLoading(false);
        return;
      }

      const verifiedFactor = factors.totp.find(
        (factor) => factor.status === "verified"
      );

      if (verifiedFactor) {
        setHasFactor(true);
        setFactorId(verifiedFactor.id);

        const { data: challenge, error: challengeError } =
          await supabase.auth.mfa.challenge({
            factorId: verifiedFactor.id,
          });

        if (challengeError) {
          setMessage(challengeError.message);
        } else {
          setChallengeId(challenge.id);
        }

        setLoading(false);
        return;
      }

      // Remove an unfinished enrollment before starting a fresh one.
      const unverifiedFactors: typeof factors.totp = [];

      for (const factor of unverifiedFactors) {
        const { error: removeError } =
          await supabase.auth.mfa.unenroll({
            factorId: factor.id,
          });

        if (removeError) {
          setMessage(removeError.message);
          setLoading(false);
          return;
        }
      }

      const { data: enrolled, error: enrollError } =
        await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "RA-X Admin Authenticator",
        });

      if (enrollError) {
        setMessage(enrollError.message);
        setLoading(false);
        return;
      }

      setFactorId(enrolled.id);
      setQrCode(enrolled.totp.qr_code);

      const { data: challenge, error: challengeError } =
        await supabase.auth.mfa.challenge({
          factorId: enrolled.id,
        });

      if (challengeError) {
        setMessage(challengeError.message);
      } else {
        setChallengeId(challenge.id);
      }

      setLoading(false);
    }

    setup();
  }, [router]);

  async function verifyCode() {
    if (code.length !== 6 || !factorId || !challengeId) {
      setMessage("Enter the six-digit authenticator code.");
      return;
    }

    setBusy(true);
    setMessage("");

    const { error } = await supabase.auth.mfa.verify({
      factorId,
      challengeId,
      code,
    });

    if (error) {
      setMessage(error.message);
      setBusy(false);
      return;
    }

    router.replace("/admin");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f7f4]">
        <p className="font-bold tracking-widest">
          RA-X SECURITY CHECK...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f7f4] px-5 py-12">
      <div className="w-full max-w-md border border-[#e8e2d7] bg-white p-8 shadow-sm">
        <p className="text-center text-3xl font-black tracking-tight">
          RA-X<span className="text-[#b99a5b]">.</span>
        </p>

        <h1 className="mt-8 text-center text-2xl font-black">
          ADMIN SECURITY
        </h1>

        <p className="mt-3 text-center text-sm leading-6 text-gray-500">
          {hasFactor
            ? "Verify your identity using your authenticator app."
            : "Connect an authenticator app to protect your admin account."}
        </p>

        {!hasFactor && qrCode && (
          <div className="mt-8 text-center">
            <p className="mb-4 text-xs font-bold tracking-widest">
              SCAN THIS QR CODE
            </p>

            <img
              src={qrCode}
              alt="Authenticator setup QR code"
              className="mx-auto h-52 w-52"
            />

            <p className="mt-5 text-xs leading-6 text-gray-500">
              Scan using Google Authenticator or Microsoft Authenticator.
              Then enter the six-digit code shown in the app.
            </p>
          </div>
        )}

        <div className="mt-8">
          <label className="text-xs font-bold tracking-widest">
            AUTHENTICATION CODE
          </label>

          <input
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            className="mt-3 w-full border border-[#e5dfd3] px-4 py-4 text-center text-2xl tracking-[0.5em] outline-none focus:border-black"
          />

          <button
            onClick={verifyCode}
            disabled={busy || code.length !== 6 || !challengeId}
            className="mt-5 w-full bg-black px-6 py-4 text-xs font-bold tracking-widest text-white transition hover:bg-[#b99a5b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "VERIFYING..." : "VERIFY & CONTINUE"}
          </button>
        </div>

        {message && (
          <p className="mt-5 border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {message}
          </p>
        )}

        <button
          onClick={async () => {
            await supabase.auth.signOut();
            router.replace("/admin/login");
          }}
          className="mt-6 w-full text-xs font-bold tracking-widest text-gray-500 hover:text-black"
        >
          SIGN OUT
        </button>
      </div>
    </main>
  );
}
