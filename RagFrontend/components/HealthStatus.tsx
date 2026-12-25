"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { RefreshCw } from "lucide-react";
import { useHealthCheck } from "@/lib/useHealthCheck";


/*
  Same palette as the DocuMind AI hero:
  ink #0D1233, paper #E9ECFB, cobalt #2433FF, marker #FFE14D
  Status colors: ok #0FA968, down #E5384F, checking = marker yellow
*/

export function HealthStatus() {
    const { isOnline, isChecking, checkHealth } = useHealthCheck();

    const state = isOnline === null ? "checking" : isOnline ? "online" : "offline";

    const label = {
        checking: "Checking server",
        online: "Server running",
        offline: "Server unreachable",
    }[state];

    return (
        <div
            role="status"
            aria-live="polite"
            title={isOnline === false ? "Unable to reach the server. Please try again shortly." : "Server status"}
            className={cn(
                "inline-flex h-10 items-center gap-2.5 rounded-full border-2 bg-white pl-3 pr-1.5 text-sm font-semibold text-[#0D1233] transition-colors",
                state === "offline" ? "border-[#E5384F]" : "border-[#0D1233]"
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    "h-2.5 w-2.5 shrink-0 rounded-full",
                    state === "checking" && "bg-[#FFE14D] ring-2 ring-[#0D1233] motion-safe:animate-pulse",
                    state === "online" && "bg-[#0FA968]",
                    state === "offline" && "bg-[#E5384F]"
                )}
            />
            <span>{label}</span>
            <button
                type="button"
                onClick={checkHealth}
                disabled={isChecking}
                aria-label="Check server status again"
                title="Check again"
                className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full bg-[#E9ECFB] text-[#2433FF] transition-colors",
                    "hover:bg-[#2433FF] hover:text-white disabled:cursor-wait",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2433FF]"
                )}
            >
                <RefreshCw className={cn("h-3.5 w-3.5", isChecking && "motion-safe:animate-spin")} />
            </button>
        </div>
    );
}