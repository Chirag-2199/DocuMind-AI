"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "./ui/Modal";
import {
    Trash2,
    Info,
    Loader2,
    Sun,
    Moon,
    Monitor,
    Key,
    Cpu,
    Eye,
    EyeOff,
    Check,
    ExternalLink,
    Sparkles,
    ShieldAlert,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import {
    getStoredApiKey,
    setStoredApiKey,
    getStoredModel,
    setStoredModel,
    DEFAULT_GEMINI_MODEL,
} from "@/lib/api";

/*
  DocuMind AI settings palette
    paper #E9ECFB   ink #0D1233   cobalt #2433FF   marker #FFE14D
    ok #0FA968      danger #E5384F
*/

interface SettingsDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onDeleteAllSessions: () => Promise<void>;
}

const AVAILABLE_MODELS = [
    { id: "gemini-3.6-flash", name: "Gemini 3.6 Flash", tag: "Fastest & Recommended" },
    { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", tag: "Thinking & Complex RAG" },
    { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", tag: "Deep Reasoning & Long Context" },
    { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", tag: "Legacy Fast" },
    { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", tag: "Legacy Pro" },
];

const THEMES = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
] as const;

const inputClass =
    "w-full rounded-xl border-2 border-[#0D1233] bg-white px-3.5 py-2.5 text-sm text-[#0D1233] placeholder:text-[#0D1233]/40 transition-shadow focus:outline-none focus:ring-4 focus:ring-[#2433FF]/25";

export function SettingsDialog({ isOpen, onClose, onDeleteAllSessions }: SettingsDialogProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const { theme, setTheme } = useTheme();

    // Gemini API Key & Model State
    const [apiKey, setApiKey] = useState("");
    const [model, setModel] = useState(DEFAULT_GEMINI_MODEL);
    const [customModel, setCustomModel] = useState("");
    const [isCustomModel, setIsCustomModel] = useState(false);
    const [showApiKey, setShowApiKey] = useState(false);
    const [isSaved, setIsSaved] = useState(false);

    useEffect(() => {
        if (isOpen) {
            const currentKey = getStoredApiKey();
            const currentModel = getStoredModel();
            setApiKey(currentKey);

            const isStandard = AVAILABLE_MODELS.some((m) => m.id === currentModel);
            if (isStandard) {
                setModel(currentModel);
                setIsCustomModel(false);
                setCustomModel("");
            } else if (currentModel) {
                setModel("custom");
                setIsCustomModel(true);
                setCustomModel(currentModel);
            } else {
                setModel(DEFAULT_GEMINI_MODEL);
            }
            setIsSaved(false);
        }
    }, [isOpen]);

    const handleSaveAiSettings = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setStoredApiKey(apiKey);
        const finalModel = isCustomModel && customModel.trim() ? customModel.trim() : model;
        setStoredModel(finalModel);
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2500);
    };

    const handleDeleteAll = async () => {
        if (confirm("Are you sure you want to delete ALL chat history? This action cannot be undone.")) {
            setIsDeleting(true);
            try {
                await onDeleteAllSessions();
                onClose();
            } catch (error) {
                console.error("Failed to delete all sessions:", error);
            } finally {
                setIsDeleting(false);
            }
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Settings & Preferences"
            description="Manage your AI model configurations, visual appearance, and account data"
        >
            <div className="space-y-6 font-sans text-[#0D1233]">
                {/* Gemini configuration */}
                <section className="overflow-hidden rounded-3xl bg-[#E9ECFB]">
                    <div className="flex items-center justify-between gap-3 bg-[#0D1233] px-5 py-4 text-white">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE14D] text-[#0D1233]">
                                <Sparkles className="h-5 w-5" />
                            </span>
                            <div>
                                <h3 className="text-base font-extrabold">Google Gemini AI Configuration</h3>
                                <p className="text-xs text-white/65">Bring your own Gemini API key &amp; select active model</p>
                            </div>
                        </div>
                        {apiKey.trim() ? (
                            <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#0FA968] px-3 py-1 text-xs font-bold text-white">
                                <Check className="h-3.5 w-3.5 stroke-[3]" /> Saved
                            </span>
                        ) : (
                            <span className="shrink-0 rounded-full bg-[#FFE14D] px-3 py-1 text-xs font-bold text-[#0D1233]">Key Required</span>
                        )}
                    </div>

                    <form onSubmit={handleSaveAiSettings} className="space-y-5 p-5">
                        {/* API key */}
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label htmlFor="gemini-api-key" className="flex items-center gap-1.5 text-sm font-bold">
                                    <Key className="h-4 w-4 text-[#2433FF]" />
                                    Gemini API Key
                                </label>
                                <a
                                    href="https://aistudio.google.com/app/apikey"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#2433FF] hover:underline"
                                >
                                    <span>Get Free Key (Google AI Studio)</span>
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            </div>
                            <div className="relative">
                                <input
                                    id="gemini-api-key"
                                    type={showApiKey ? "text" : "password"}
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="Paste your Gemini API key (e.g. AIzaSy...)"
                                    className={`${inputClass} pr-11 font-mono`}
                                    autoComplete="off"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowApiKey(!showApiKey)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-[#0D1233]/60 transition-colors hover:bg-[#E9ECFB] hover:text-[#0D1233]"
                                    title={showApiKey ? "Hide Key" : "Show Key"}
                                    aria-label={showApiKey ? "Hide API key" : "Show API key"}
                                >
                                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            <p className="text-xs leading-relaxed text-[#0D1233]/65">
                                Stored securely in your browser&apos;s localStorage and sent only with your chat requests.
                            </p>
                        </div>

                        {/* Model */}
                        <div className="space-y-2">
                            <label htmlFor="gemini-model" className="flex items-center gap-1.5 text-sm font-bold">
                                <Cpu className="h-4 w-4 text-[#2433FF]" />
                                Gemini Model
                            </label>
                            <select
                                id="gemini-model"
                                value={isCustomModel ? "custom" : model}
                                onChange={(e) => {
                                    if (e.target.value === "custom") {
                                        setIsCustomModel(true);
                                    } else {
                                        setIsCustomModel(false);
                                        setModel(e.target.value);
                                    }
                                }}
                                className={`${inputClass} cursor-pointer font-semibold`}
                            >
                                {AVAILABLE_MODELS.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.name} — {m.tag}
                                    </option>
                                ))}
                                <option value="custom">Custom Model ID...</option>
                            </select>

                            {isCustomModel && (
                                <input
                                    type="text"
                                    value={customModel}
                                    onChange={(e) => setCustomModel(e.target.value)}
                                    placeholder="Enter model identifier (e.g. gemini-3.6-flash)"
                                    aria-label="Custom model identifier"
                                    className={`${inputClass} mt-2 font-mono`}
                                />
                            )}
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                className="flex cursor-pointer items-center gap-2 rounded-full bg-[#2433FF] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0D1233] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433FF]"
                            >
                                {isSaved ? (
                                    <>
                                        <Check className="h-4 w-4 stroke-[3]" />
                                        <span>Saved Successfully</span>
                                    </>
                                ) : (
                                    <span>Save Configuration</span>
                                )}
                            </button>
                        </div>
                    </form>
                </section>

                {/* Appearance */}
                <section className="space-y-3">
                    <h3 className="text-sm font-extrabold">Appearance Theme</h3>
                    <div className="grid grid-cols-3 gap-3">
                        {THEMES.map(({ id, label, icon: Icon }) => {
                            const active = theme === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setTheme(id)}
                                    aria-pressed={active}
                                    className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-[#0D1233] p-4 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433FF] ${active ? "bg-[#0D1233] text-white" : "bg-white hover:bg-[#E9ECFB]"
                                        }`}
                                >
                                    <Icon className={`h-5 w-5 ${active ? "text-[#FFE14D]" : "text-[#2433FF]"}`} />
                                    <span>{label}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* About */}
                <section className="space-y-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-extrabold">
                        <Info className="h-4 w-4" />
                        About DocuMind AI
                    </h3>
                    <div className="space-y-2 rounded-2xl bg-[#E9ECFB] p-4">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold">DocuMind AI Enterprise RAG</p>
                            <span className="rounded-md bg-[#FFE14D] px-2 py-0.5 text-xs font-bold">v2.1.0</span>
                        </div>
                        <p className="text-xs leading-relaxed text-[#0D1233]/70">
                            Hybrid retrieval pipeline powered by Google Gemini, Pinecone vector search, FlashRank reranker, and Supabase Postgres.
                        </p>
                    </div>
                </section>

                {/* Danger zone */}
                <section className="space-y-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#E5384F]">
                        <ShieldAlert className="h-4 w-4" />
                        Danger Zone
                    </h3>
                    <div className="space-y-3 rounded-2xl border-2 border-[#E5384F] p-4">
                        <p className="text-sm font-medium leading-relaxed text-[#B0172F]">
                            Permanently delete all of your chat sessions, messages, and vector embeddings.
                        </p>
                        <button
                            type="button"
                            onClick={handleDeleteAll}
                            disabled={isDeleting}
                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#E5384F] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#B0172F] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5384F]"
                        >
                            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                            <span>{isDeleting ? "Deleting All Chats..." : "Clear All My Chats"}</span>
                        </button>
                    </div>
                </section>
            </div>
        </Modal>
    );
}