"use client"

import { useState, useRef, useEffect } from "react"
import { MoreHorizontal, Pin, Edit3, Trash2 } from "lucide-react"
import { cls, timeAgo } from "./utils"
import { motion, AnimatePresence } from "framer-motion"

export default function ConversationRow({ data, active, onSelect, onTogglePin, onDelete, onRename, showMeta }) {
  const [showMenu, setShowMenu] = useState(false)
  const menuRef = useRef(null)
  const count = Array.isArray(data.messages) ? data.messages.length : data.messageCount

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false)
      }
    }

    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [showMenu])

  const handlePin = (e) => {
    e.stopPropagation()
    onTogglePin?.()
    setShowMenu(false)
  }

  const handleRename = (e) => {
    e.stopPropagation()
    const newName = prompt(`Rename chat "${data.title}" to:`, data.title)
    if (newName && newName.trim() && newName !== data.title) {
      onRename?.(data.id, newName.trim())
    }
    setShowMenu(false)
  }

  const handleDelete = (e) => {
    e.stopPropagation()
    if (confirm(`Are you sure you want to delete "${data.title}"?`)) {
      onDelete?.(data.id)
    }
    setShowMenu(false)
  }

  return (
    <div className="group relative">
      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => e.key === "Enter" && onSelect?.()}
        className={cls(
          "flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-left transition-colors",
          active
            ? "bg-secondary/80 text-foreground"
            : "hover:bg-secondary/60",
        )}
        title={data.title}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {data.pinned && <Pin className="h-3 w-3 shrink-0 text-muted-foreground" />}
            <span className="truncate text-sm font-medium tracking-tight">{data.title}</span>
            <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(data.updatedAt)}</span>
          </div>
          {showMeta && <div className="mt-0.5 text-[11px] text-muted-foreground">{count} messages</div>}
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={(e) => {
              e.stopPropagation()
              setShowMenu(!showMenu)
            }}
            className="rounded-lg p-1 text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:bg-muted/60"
            aria-label="Chat options"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          <AnimatePresence>
            {showMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute right-0 top-full mt-1 w-36 rounded-xl border border-border bg-card py-1 shadow-lg z-[100]"
              >
                <button
                  onClick={handlePin}
                  className="w-full px-3 py-1.5 text-left text-xs hover:bg-secondary flex items-center gap-2"
                >
                  {data.pinned ? (
                    <>
                      <Pin className="h-3 w-3" />
                      Unpin
                    </>
                  ) : (
                    <>
                      <Pin className="h-3 w-3" />
                      Pin
                    </>
                  )}
                </button>
                <button
                  onClick={handleRename}
                  className="w-full px-3 py-1.5 text-left text-xs hover:bg-secondary flex items-center gap-2"
                >
                  <Edit3 className="h-3 w-3" />
                  Rename
                </button>
                <button
                  onClick={handleDelete}
                  className="w-full px-3 py-1.5 text-left text-xs text-destructive hover:bg-secondary flex items-center gap-2"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

    </div>
  )
}
