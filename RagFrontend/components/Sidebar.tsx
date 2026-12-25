import React, { useState, useEffect, useRef } from "react";
import {
    MessageSquare,
    FileText,
    Settings,
    Trash2,
    Loader2,
    User,
    LogOut,
    LogIn,
    Sparkles,
    PanelLeft,
    Pencil,
    Check,
    X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
    Session,
    updateSessionTitle,
    hasConfiguredApiKey,
    getStoredModel,
    getFreePromptCount,
    FREE_PROMPT_LIMIT,
    FREE_SESSION_LIMIT,
} from "@/lib/api";
import Link from "next/link";
import { SettingsDialog } from "./SettingsDialog";
import { AuthModal } from "./AuthModal";
import { ApiKeySetupModal } from "./ApiKeySetupModal";
import { useAuth } from "@/components/AuthProvider";

/*
  DocuMind AI sidebar palette
    paper #E9ECFB   ink #0D1233   cobalt #2433FF   marker #FFE14D
*/

interface SidebarProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    sessions: Session[];
    currentSessionId: string | null;
    onSelectSession: (sessionId: string) => void;
    onNewChat: () => Promise<void>;
    onDeleteSession: (sessionId: string) => Promise<void>;
    onDeleteAllSessions: () => Promise<void>;
    onUpdateSessionTitle?: (sessionId: string, newTitle: string) => Promise<void>;
    isLoading?: boolean;
}

function groupSessionsByRecency(sessions: Session[]) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const groups: { label: string; sessions: Session[] }[] = [
        { label: "Today", sessions: [] },
        { label: "Yesterday", sessions: [] },
        { label: "Previous 7 Days", sessions: [] },
        { label: "Older", sessions: [] },
    ];

    sessions.forEach((session) => {
        const date = new Date(session.created_at || Date.now());
        if (date >= today) {
            groups[0].sessions.push(session);
        } else if (date >= yesterday) {
            groups[1].sessions.push(session);
        } else if (date >= sevenDaysAgo) {
            groups[2].sessions.push(session);
        } else {
            groups[3].sessions.push(session);
        }
    });

    return groups.filter((g) => g.sessions.length > 0);
}

export function Sidebar({
    isOpen,
    setIsOpen,
    sessions,
    currentSessionId,
    onSelectSession,
    onNewChat,
    onDeleteSession,
    onDeleteAllSessions,
    onUpdateSessionTitle,
    isLoading,
}: SidebarProps) {
    const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
    const [sessionToDelete, setSessionToDelete] = useState<Session | null>(null);
    const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
    const [editingTitle, setEditingTitle] = useState("");
    const [isSavingTitle, setIsSavingTitle] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
    const [apiKeyModalReason, setApiKeyModalReason] = useState<"onboarding" | "limit_reached" | "doc_limit">("onboarding");

    // Key state for sidebar widget
    const [hasKey, setHasKey] = useState(false);
    const [currentModel, setCurrentModel] = useState("gemini-3.6-flash");
    const [freePromptsUsed, setFreePromptsUsed] = useState(0);

    const { user, signOut } = useAuth();
    const editInputRef = useRef<HTMLInputElement>(null);

    const refreshKeyState = () => {
        const keyExists = hasConfiguredApiKey();
        setHasKey(keyExists);
        setCurrentModel(getStoredModel());
        setFreePromptsUsed(getFreePromptCount());
    };

    useEffect(() => {
        refreshKeyState();

        // First-time visit or login: show setup prompt if no key is configured
        if (typeof window !== "undefined") {
            const hasKeyNow = hasConfiguredApiKey();
            const prompted = localStorage.getItem("askdoc_gemini_setup_prompted");
            if (!hasKeyNow && !prompted) {
                localStorage.setItem("askdoc_gemini_setup_prompted", "true");
                setApiKeyModalReason("onboarding");
                setIsApiKeyModalOpen(true);
            }
        }
    }, [isOpen, user]);

    useEffect(() => {
        if (editingSessionId && editInputRef.current) {
            editInputRef.current.focus();
            editInputRef.current.select();
        }
    }, [editingSessionId]);

    const handleStartEdit = (e: React.MouseEvent, session: Session) => {
        e.preventDefault();
        e.stopPropagation();
        setEditingSessionId(session.id);
        setEditingTitle(session.title || "New Chat");
    };

    const handleCancelEdit = (e?: React.MouseEvent) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        setEditingSessionId(null);
        setEditingTitle("");
    };

    const handleSaveTitle = async (e: React.FormEvent | React.MouseEvent, sessionId: string) => {
        e.preventDefault();
        e.stopPropagation();
        const trimmed = editingTitle.trim();
        if (!trimmed) return;
        setIsSavingTitle(true);
        try {
            if (onUpdateSessionTitle) {
                await onUpdateSessionTitle(sessionId, trimmed);
            } else {
                await updateSessionTitle(sessionId, trimmed);
            }
            setEditingSessionId(null);
        } catch (err) {
            console.error("Failed to update session title:", err);
        } finally {
            setIsSavingTitle(false);
        }
    };

    const handleNewChatClick = async () => {
        // Enforce free tier 1-session limit if user has no custom API key
        if (!hasConfiguredApiKey() && sessions.length >= FREE_SESSION_LIMIT) {
            setApiKeyModalReason("limit_reached");
            setIsApiKeyModalOpen(true);
            return;
        }

        setIsCreating(true);
        try {
            await onNewChat();
        } finally {
            setIsCreating(false);
        }
    };

    const handleDeleteClick = (e: React.MouseEvent, session: Session) => {
        e.preventDefault();
        e.stopPropagation();
        setSessionToDelete(session);
    };

    const handleConfirmDelete = async () => {
        if (!sessionToDelete) return;
        setDeletingSessionId(sessionToDelete.id);
        try {
            await onDeleteSession(sessionToDelete.id);
            setSessionToDelete(null);
        } catch (err) {
            console.error("Failed to delete session:", err);
        } finally {
            setDeletingSessionId(null);
        }
    };

    const handleSignOut = async () => {
        await signOut();
    };

    const sessionGroups = groupSessionsByRecency(sessions);

    return (
        <>
            {/* Mobile overlay */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.5 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsOpen(false)}
                        className="fixed inset-0 z-40 bg-[#0D1233] md:hidden"
                    />
                )}
            </AnimatePresence>

            {/* Sidebar */}
            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-50 flex flex-col bg-[#0D1233] text-white transition-all duration-300 ease-in-out md:static",
                    isOpen ? "w-64 translate-x-0" : "-translate-x-full md:w-0 md:translate-x-0 md:overflow-hidden"
                )}
                aria-label="Chat history"
            >
                {/* Brand */}
                <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/15 px-4">
                    <Link href="/" className="flex items-center gap-2.5 text-lg font-extrabold transition-opacity hover:opacity-85">
                        <span aria-hidden="true" className="relative h-7 w-7 rounded-md bg-[#2433FF]">
                            <span className="absolute inset-x-1.5 top-[11px] h-2 rounded-sm bg-[#FFE14D]" />
                        </span>
                        DocuMind AI
                    </Link>
                    <button
                        onClick={() => setIsOpen(false)}
                        className="cursor-pointer rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/15 hover:text-white"
                        title="Close Sidebar"
                        aria-label="Close Sidebar"
                    >
                        <PanelLeft className="h-4 w-4" />
                    </button>
                </div>

                {/* Sessions */}
                <div className="custom-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4 text-sm">
                    {isLoading ? (
                        <div className="flex h-32 flex-col items-center justify-center gap-2 text-white/60">
                            <Loader2 className="h-4 w-4 animate-spin text-[#FFE14D]" />
                            <span className="text-xs">Loading chats...</span>
                        </div>
                    ) : sessions.length === 0 ? (
                        <div className="space-y-1 px-3 py-10 text-center">
                            <p className="text-sm font-bold">No conversations yet</p>
                            <p className="text-xs leading-relaxed text-white/60">Upload a document or ask a question to start.</p>
                        </div>
                    ) : (
                        sessionGroups.map((group) => (
                            <div key={group.label} className="space-y-1">
                                <div className="px-2 pb-1 text-xs font-bold text-white/50">{group.label}</div>
                                <AnimatePresence initial={false}>
                                    {group.sessions.map((session) => {
                                        const isActive = session.id === currentSessionId;
                                        const isEditing = editingSessionId === session.id;

                                        return (
                                            <motion.div
                                                key={session.id}
                                                layout
                                                initial={{ opacity: 0, y: -4 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                transition={{ duration: 0.15 }}
                                            >
                                                {isEditing ? (
                                                    <form
                                                        onSubmit={(e) => handleSaveTitle(e, session.id)}
                                                        className="flex items-center gap-1 rounded-xl bg-white px-2 py-1.5 text-[#0D1233] ring-2 ring-[#FFE14D]"
                                                    >
                                                        <input
                                                            ref={editInputRef}
                                                            type="text"
                                                            value={editingTitle}
                                                            onChange={(e) => setEditingTitle(e.target.value)}
                                                            className="min-w-0 flex-1 bg-transparent px-1 text-sm font-semibold focus:outline-none"
                                                            disabled={isSavingTitle}
                                                            maxLength={60}
                                                            aria-label="Chat title"
                                                        />
                                                        <button
                                                            type="submit"
                                                            disabled={isSavingTitle}
                                                            className="shrink-0 cursor-pointer rounded-md p-1 text-[#2433FF] transition-colors hover:bg-[#E9ECFB]"
                                                            title="Save"
                                                            aria-label="Save title"
                                                        >
                                                            {isSavingTitle ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={handleCancelEdit}
                                                            disabled={isSavingTitle}
                                                            className="shrink-0 cursor-pointer rounded-md p-1 text-[#E5384F] transition-colors hover:bg-[#E5384F]/10"
                                                            title="Cancel"
                                                            aria-label="Cancel editing"
                                                        >
                                                            <X className="h-3.5 w-3.5" />
                                                        </button>
                                                    </form>
                                                ) : (
                                                    <div
                                                        onClick={() => onSelectSession(session.id)}
                                                        className={cn(
                                                            "group flex w-full cursor-pointer select-none items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors",
                                                            isActive ? "bg-[#FFE14D] font-bold text-[#0D1233]" : "text-white/75 hover:bg-white/10 hover:text-white"
                                                        )}
                                                    >
                                                        <div className="flex min-w-0 items-center gap-2.5 truncate pr-1">
                                                            {session.file_path || session.file_name ? (
                                                                <FileText className={cn("h-4 w-4 shrink-0", isActive ? "text-[#2433FF]" : "text-white/50 group-hover:text-[#FFE14D]")} />
                                                            ) : (
                                                                <MessageSquare className={cn("h-4 w-4 shrink-0", isActive ? "text-[#2433FF]" : "text-white/50 group-hover:text-white")} />
                                                            )}
                                                            <span className="truncate leading-snug">{session.title || "New Chat"}</span>
                                                        </div>
                                                        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => handleStartEdit(e, session)}
                                                                className={cn("cursor-pointer rounded-md p-1 transition-colors", isActive ? "hover:bg-[#0D1233]/15" : "hover:bg-white/15")}
                                                                title="Rename chat"
                                                                aria-label="Rename chat"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => handleDeleteClick(e, session)}
                                                                disabled={deletingSessionId === session.id}
                                                                className={cn("cursor-pointer rounded-md p-1 transition-colors disabled:opacity-100", isActive ? "text-[#B0172F] hover:bg-[#0D1233]/15" : "text-[#FF7A8D] hover:bg-white/15")}
                                                                title="Delete session"
                                                                aria-label="Delete chat"
                                                            >
                                                                {deletingSessionId === session.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer: key status, profile, settings */}
                <div className="shrink-0 space-y-2.5 border-t border-white/15 p-3">
                    {!hasKey ? (
                        <button
                            onClick={() => {
                                setApiKeyModalReason("onboarding");
                                setIsApiKeyModalOpen(true);
                            }}
                            className="group w-full cursor-pointer rounded-xl bg-[#FFE14D] p-3 text-left text-[#0D1233] transition-colors hover:bg-white"
                        >
                            <div className="flex items-center gap-2.5">
                                <Sparkles className="h-4 w-4 shrink-0" />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="truncate text-xs font-extrabold">Free Trial Active</p>
                                        <span className="rounded bg-[#0D1233] px-1.5 py-0.5 text-[11px] font-bold text-[#FFE14D]">
                                            {Math.min(freePromptsUsed, FREE_PROMPT_LIMIT)}/{FREE_PROMPT_LIMIT}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 text-[11px] font-bold">Setup Gemini Key for unlimited →</p>
                                </div>
                            </div>
                        </button>
                    ) : (
                        <button
                            onClick={() => setIsSettingsOpen(true)}
                            className="w-full cursor-pointer rounded-xl border border-[#0FA968] bg-[#0FA968]/15 p-3 text-left transition-colors hover:bg-[#0FA968]/25"
                        >
                            <div className="flex items-center gap-2.5">
                                <Check className="h-4 w-4 shrink-0 stroke-[3] text-[#3DDC97]" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-extrabold text-[#3DDC97]">Gemini Key Active</p>
                                    <p className="truncate text-[11px] text-white/65">{currentModel}</p>
                                </div>
                            </div>
                        </button>
                    )}

                    <div className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
                        <div className="flex min-w-0 items-center gap-2.5 truncate pr-1">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2433FF] text-xs font-bold text-white">
                                {user?.email ? user.email[0].toUpperCase() : <User className="h-3.5 w-3.5" />}
                            </span>
                            <span className="truncate text-xs font-semibold">{user?.email || "Guest User"}</span>
                        </div>
                        {user ? (
                            <button
                                onClick={handleSignOut}
                                className="cursor-pointer rounded-md p-1.5 text-[#FF7A8D] transition-colors hover:bg-white/15"
                                title="Sign Out"
                                aria-label="Sign out"
                            >
                                <LogOut className="h-4 w-4" />
                            </button>
                        ) : (
                            <button
                                onClick={() => setIsAuthOpen(true)}
                                className="flex cursor-pointer items-center gap-1 rounded-md bg-[#FFE14D] px-2.5 py-1 text-xs font-bold text-[#0D1233] transition-colors hover:bg-white"
                                title="Sign In"
                            >
                                <LogIn className="h-3 w-3" />
                                <span>Sign In</span>
                            </button>
                        )}
                    </div>

                    <button
                        onClick={() => setIsSettingsOpen(true)}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <Settings className="h-4 w-4 shrink-0" />
                        <span>Settings &amp; Info</span>
                    </button>
                </div>
            </aside>

            {/* Delete confirmation modal */}
            <AnimatePresence>
                {sessionToDelete && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.6 }}
                            exit={{ opacity: 0 }}
                            onClick={() => !deletingSessionId && setSessionToDelete(null)}
                            className="fixed inset-0 bg-[#0D1233]"
                        />
                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Delete chat"
                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            transition={{ duration: 0.15 }}
                            className="relative z-10 mx-4 w-full max-w-sm space-y-4 rounded-3xl border-2 border-[#0D1233] bg-white p-6 text-[#0D1233] shadow-2xl"
                        >
                            <div className="flex items-start gap-3.5">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E5384F] text-white">
                                    <Trash2 className="h-5 w-5" />
                                </span>
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <h3 className="text-lg font-extrabold">Delete Chat?</h3>
                                    <p className="text-sm leading-relaxed text-[#0D1233]/75">
                                        Are you sure you want to delete <span className="break-all font-bold text-[#0D1233]">&ldquo;{sessionToDelete.title || "this chat"}&rdquo;</span>?
                                    </p>
                                    <p className="text-xs font-semibold text-[#E5384F]">
                                        This will permanently remove all messages, uploaded files, and vector index data across all storage tiers.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 border-t-2 border-[#0D1233]/10 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setSessionToDelete(null)}
                                    disabled={!!deletingSessionId}
                                    className="cursor-pointer rounded-full border-2 border-[#0D1233] px-4 py-2 text-xs font-bold transition-colors hover:bg-[#0D1233] hover:text-white disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmDelete}
                                    disabled={!!deletingSessionId}
                                    className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#E5384F] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B0172F] disabled:opacity-70"
                                >
                                    {deletingSessionId ? (
                                        <><Loader2 className="h-3.5 w-3.5 animate-spin" /><span>Deleting...</span></>
                                    ) : (
                                        <><Trash2 className="h-3.5 w-3.5" /><span>Delete</span></>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <ApiKeySetupModal
                isOpen={isApiKeyModalOpen}
                onClose={() => {
                    setIsApiKeyModalOpen(false);
                    refreshKeyState();
                }}
                reason={apiKeyModalReason}
                onSuccess={refreshKeyState}
            />

            <SettingsDialog
                isOpen={isSettingsOpen}
                onClose={() => {
                    setIsSettingsOpen(false);
                    refreshKeyState();
                }}
                onDeleteAllSessions={onDeleteAllSessions}
            />

            <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} canClose={!!user} />
        </>
    );
}