import { Sparkles, ChevronDown } from "lucide-react"
import { cls } from "./utils"

export default function Message({ role, children, thinking, boxed }) {
  const isUser = role === "user"
  const isBoxed = isUser || boxed
  return (
    <div className={cls("flex gap-3", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-secondary text-[10px] font-bold text-foreground">
          AI
        </div>
      )}
      <div
        className={cls(
          "text-sm",
          isBoxed
            ? "max-w-[80%] rounded-3xl px-4 py-2.5 shadow-sm border"
            : "max-w-[90%] py-1",
          isUser
            ? "bg-primary text-primary-foreground border-transparent"
            : isBoxed
              ? "bg-card text-foreground border-border"
              : "text-foreground",
        )}
      >
        {!isUser && thinking && (
          <details className="group mb-3">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground">
              <Sparkles className="h-3 w-3 text-primary" />
              <span>Show thinking</span>
              <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-2 whitespace-pre-wrap text-[11px] leading-4 text-muted-foreground">
              {thinking}
            </div>
          </details>
        )}
        {children}
      </div>
      {isUser && (
        <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-secondary text-[10px] font-bold text-foreground">
          JD
        </div>
      )}
    </div>
  )
}
