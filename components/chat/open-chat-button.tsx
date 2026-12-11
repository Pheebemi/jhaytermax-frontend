"use client"

import { MessageCircle } from "lucide-react"

import { openChat } from "@/lib/chat"
import { cn } from "@/lib/utils"

export function OpenChatButton({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={() => openChat()} className={cn("inline-flex items-center justify-center gap-2", className)}>
      {children ?? (
        <>
          <MessageCircle className="size-4" /> Start a chat
        </>
      )}
    </button>
  )
}
