import React, { useState, useRef } from "react";
import { Paperclip, ArrowUp, X, FileText, Clipboard, Loader2, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { ingestText } from "@/lib/api";

/*
  DocuMind AI input palette
    paper #E9ECFB   ink #0D1233   cobalt #2433FF   marker #FFE14D
*/

export interface AttachedDoc {
    name: string;
    size?: number | null;
    url?: string | null;
}

interface InputAreaProps {
    onSendMessage: (message: string, files?: File[]) => void;
    onUploadFiles?: (files: File[]) => Promise<void>;
    isUploading?: boolean;
    uploadingFileName?: string | null;
    currentSessionId: string | null;
    attachedDocuments?: AttachedDoc[];
    onIngest?: () => void;
}

export function InputArea({
    onSendMessage,
    onUploadFiles,
    isUploading = false,
    uploadingFileName = null,
    currentSessionId,
    attachedDocuments = [],
    onIngest,
}: InputAreaProps) {
    const [input, setInput] = useState("");
    const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
    const [pasteTitle, setPasteTitle] = useState("");
    const [pasteContent, setPasteContent] = useState("");
    const [isIngesting, setIsIngesting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (!isUploading) {
                handleSend();
            }
        }
    };

    const handleSend = () => {
        if (isUploading) return;
        if (input.trim()) {
            onSendMessage(input, []);
            setInput("");
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const selectedFiles = Array.from(e.target.files);
            // Reset input value to allow re-selection
            e.target.value = "";
            if (onUploadFiles) {
                await onUploadFiles(selectedFiles);
            }
        }
    };

    const handlePasteSubmit = async () => {
        if (!pasteContent.trim() || !currentSessionId) return;

        setIsIngesting(true);
        try {
            await ingestText(currentSessionId, pasteContent, pasteTitle || "Pasted Text");
            setIsPasteModalOpen(false);
            setPasteTitle("");
            setPasteContent("");
            if (onIngest) onIngest();
        } catch (error) {
            console.error("Failed to ingest text:", error);
        } finally {
            setIsIngesting(false);
        }
    };

    const canSend = !isUploading && !!input.trim();

    return (
        <div className="relative w-full bg-[#E9ECFB] px-4 pb-4 pt-2 font-serif text-[#0D1233] sm:px-6">
            {/* Paste text dialog */}
            {isPasteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="fixed inset-0 bg-[#0D1233]/60" onClick={() => setIsPasteModalOpen(false)} aria-hidden="true" />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="paste-dialog-title"
                        className="relative z-10 w-full max-w-lg space-y-4 rounded-3xl border-2 border-[#0D1233] bg-white p-6 font-sans shadow-2xl"
                    >
                        <div className="flex items-center justify-between">
                            <h3 id="paste-dialog-title" className="text-xl font-extrabold">Paste Raw Text</h3>
                            <button
                                onClick={() => setIsPasteModalOpen(false)}
                                className="cursor-pointer rounded-full p-1.5 transition-colors hover:bg-[#E9ECFB]"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <input
                            type="text"
                            placeholder="Title (optional)"
                            aria-label="Title (optional)"
                            value={pasteTitle}
                            onChange={(e) => setPasteTitle(e.target.value)}
                            className="w-full rounded-xl border-2 border-[#0D1233] bg-white px-3.5 py-3 text-sm font-semibold placeholder:text-[#0D1233]/40 focus:outline-none focus:ring-4 focus:ring-[#2433FF]/25"
                        />
                        <textarea
                            placeholder="Paste your text content here..."
                            aria-label="Text content"
                            value={pasteContent}
                            onChange={(e) => setPasteContent(e.target.value)}
                            className="h-48 w-full resize-none rounded-xl border-2 border-[#0D1233] bg-white px-3.5 py-3 text-sm font-medium placeholder:text-[#0D1233]/40 focus:outline-none focus:ring-4 focus:ring-[#2433FF]/25"
                        />
                        <div className="flex justify-end gap-2 pt-1">
                            <button
                                onClick={() => setIsPasteModalOpen(false)}
                                className="cursor-pointer rounded-full border-2 border-[#0D1233] px-5 py-2 text-xs font-bold transition-colors hover:bg-[#0D1233] hover:text-white"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handlePasteSubmit}
                                disabled={isIngesting || !pasteContent.trim()}
                                className="cursor-pointer rounded-full bg-[#2433FF] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0D1233] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isIngesting ? "Ingesting..." : "Ingest Text"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Composer */}
            <div
                className={cn(
                    "relative mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border-2 bg-white transition-shadow duration-200",
                    isUploading
                        ? "border-[#2433FF] ring-4 ring-[#2433FF]/20"
                        : "border-[#0D1233] focus-within:ring-4 focus-within:ring-[#2433FF]/25"
                )}
            >
                {/* Upload progress banner */}
                {isUploading && (
                    <div role="status" className="flex items-center gap-2 bg-[#FFE14D] px-4 py-2.5 font-sans text-xs text-[#0D1233]">
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                        <span className="font-bold">
                            Indexing &amp; Uploading {uploadingFileName ? `"${uploadingFileName}"` : "document"}...
                        </span>
                        <span className="hidden text-[11px] font-medium text-[#0D1233]/75 sm:inline">
                            (Storing in Supabase Storage &amp; generating vector embeddings — please wait)
                        </span>
                    </div>
                )}

                {/* Attached documents */}
                {attachedDocuments.length > 0 && !isUploading && (
                    <div className="flex items-center gap-2.5 overflow-x-auto bg-[#E9ECFB] px-4 py-2.5 font-sans">
                        <div className="flex shrink-0 items-center gap-1 text-xs font-bold text-[#0D1233]/65">
                            <Paperclip className="h-3.5 w-3.5 text-[#2433FF]" />
                            <span>Attached:</span>
                        </div>
                        <div className="flex flex-nowrap items-center gap-1.5">
                            {attachedDocuments.map((doc, idx) => (
                                <div
                                    key={idx}
                                    className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold"
                                >
                                    <FileText className="h-3.5 w-3.5 shrink-0 text-[#2433FF]" />
                                    <span className="max-w-[150px] truncate">{doc.name}</span>
                                    {doc.size ? (
                                        <span className="text-[11px] font-medium text-[#0D1233]/60">
                                            ({doc.size > 1024 * 1024 ? `${(doc.size / (1024 * 1024)).toFixed(1)} MB` : `${(doc.size / 1024).toFixed(0)} KB`})
                                        </span>
                                    ) : null}
                                    {doc.url && (
                                        <a
                                            href={doc.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="rounded p-0.5 text-[#0D1233]/60 transition-colors hover:text-[#2433FF]"
                                            title="Open full document in new tab"
                                            aria-label={`Open ${doc.name} in new tab`}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <ExternalLink className="h-3.5 w-3.5" />
                                        </a>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Text input */}
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isUploading}
                    aria-label="Message"
                    placeholder={isUploading ? "Uploading and indexing document... Please wait..." : "Ask anything or search documents..."}
                    className={cn(
                        "max-h-[200px] min-h-[72px] w-full resize-none border-0 bg-transparent p-4 text-lg font-medium leading-relaxed text-[#0D1233] outline-none placeholder:text-[#0D1233]/45 focus:outline-none focus:ring-0",
                        isUploading && "cursor-not-allowed opacity-60"
                    )}
                    rows={1}
                />

                {/* Actions */}
                <div className="flex items-center justify-between px-3.5 pb-3 font-sans">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploading}
                            className={cn(
                                "flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#0D1233] px-3.5 py-1.5 text-xs font-bold transition-colors hover:bg-[#0D1233] hover:text-white",
                                isUploading && "cursor-not-allowed opacity-40"
                            )}
                            title={isUploading ? "Indexing in progress..." : "Upload document (PDF, DOCX, XLSX, TXT)"}
                            aria-label="Upload document"
                        >
                            <Paperclip className="h-4 w-4" />
                            <span className="hidden sm:inline">Attach</span>
                        </button>
                        <button
                            onClick={() => setIsPasteModalOpen(true)}
                            disabled={isUploading}
                            className={cn(
                                "flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#0D1233] px-3.5 py-1.5 text-xs font-bold transition-colors hover:bg-[#0D1233] hover:text-white",
                                isUploading && "cursor-not-allowed opacity-40"
                            )}
                            title="Paste text"
                            aria-label="Paste text"
                        >
                            <Clipboard className="h-4 w-4" />
                            <span className="hidden sm:inline">Paste text</span>
                        </button>
                        <input
                            type="file"
                            multiple
                            accept=".pdf,.docx,.xlsx,.csv,.pptx,.txt"
                            className="hidden"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            disabled={isUploading}
                        />
                    </div>

                    <button
                        onClick={handleSend}
                        disabled={!canSend}
                        className={cn(
                            "flex h-10 w-10 items-center justify-center rounded-full transition-colors",
                            canSend
                                ? "cursor-pointer bg-[#2433FF] text-white hover:bg-[#0D1233]"
                                : "cursor-not-allowed bg-[#E9ECFB] text-[#0D1233]/40"
                        )}
                        title={isUploading ? "Indexing document..." : "Send message"}
                        aria-label="Send message"
                    >
                        {isUploading ? <Loader2 className="h-4 w-4 animate-spin text-[#2433FF]" /> : <ArrowUp className="h-5 w-5 stroke-[2.5]" />}
                    </button>
                </div>
            </div>

            <p className="mx-auto mt-2.5 max-w-4xl text-center font-sans text-xs font-medium text-[#0D1233]/60">
                DocuMind AI uses Gemini &amp; Pinecone vector search. Double check critical details.
            </p>
        </div>
    );
}