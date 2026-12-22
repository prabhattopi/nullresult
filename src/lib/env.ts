/**
 * Server-only environment configuration helper.
 * Never import this file inside a `"use client"` component — doing so would
 * expose which server secrets exist (even though Next.js strips values).
 */
export function getServerEnvStatus() {
  return {
    hasGemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
    hasGroq: Boolean(process.env.GROQ_API_KEY?.trim()),
    groqModel: process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b",
    hasSupabase: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
    ),
    hasAdaption: Boolean(process.env.ADAPTION_API_KEY?.trim()),
    openAlexEmail: process.env.OPENALEX_CONTACT_EMAIL?.trim() || "",
  };
}
