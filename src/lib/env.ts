/**
 * Server-only environment configuration helper.
 * Never import this file inside a `"use client"` component.
 * Supports both latest Supabase Publishable keys (`sb_publishable_...`)
 * and legacy anon keys.
 */
export function getServerEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";
  const supabaseSecretKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";

  return {
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || "",
    geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
    groqApiKey: process.env.GROQ_API_KEY?.trim() || "",
    groqModel: process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b",
    adaptionApiKey: process.env.ADAPTION_API_KEY?.trim() || "",
    openAlexEmail: process.env.OPENALEX_CONTACT_EMAIL?.trim() || "",
    supabaseUrl,
    supabasePublishableKey,
    supabaseSecretKey,
    appUrl: process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000",
  };
}

export function getServerEnvStatus() {
  const env = getServerEnv();
  return {
    hasGemini: Boolean(env.geminiApiKey),
    geminiModel: env.geminiModel,
    hasGroq: Boolean(env.groqApiKey),
    groqModel: env.groqModel,
    hasAdaption: Boolean(env.adaptionApiKey),
    hasOpenAlexEmail: Boolean(env.openAlexEmail),
    hasSupabase: Boolean(env.supabaseUrl && env.supabasePublishableKey),
    hasSupabaseSecret: Boolean(env.supabaseSecretKey),
  };
}
