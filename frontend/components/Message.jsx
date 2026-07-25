import { Sparkles, ChevronDown } from "lucide-react"
import { cls } from "./utils"

export default function Message({ role, children, thinking, boxed }) {
  const isUser = role === "user"
  const isBoxed = isUser || boxed
  return (
    <div className={cls("flex gap-3", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[10px] font-bold text-stone-900">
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
            ? "bg-white text-stone-900 border-transparent"
            : isBoxed
              ? "bg-stone-900 text-stone-100 border-stone-800"
              : "text-stone-100",
        )}
      >
        {!isUser && thinking && (
          <details className="group mb-3">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 text-[11px] font-medium text-stone-400 hover:text-stone-300">
              <Sparkles className="h-3 w-3 text-blue-400" />
              <span>Show thinking</span>
              <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-2 whitespace-pre-wrap text-[11px] leading-4 text-stone-400">
              {thinking}
            </div>
          </details>
        )}
        {children}
      </div>
      {isUser && (
        <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[10px] font-bold text-stone-900">
          JD
        </div>
      )}
    </div>
  )
}
