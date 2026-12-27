"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useT } from "@/i18n/context"

type Question = {
  title: string
  text?: string
  /** What the yes button says: "Delete", "Paid cash" */
  yes: string
  /** What the other button says, when "Cancel" could be read two ways */
  no?: string
  danger?: boolean
}

/**
 * Our own yes/no question in place of the browser's grey box.
 * `const { confirm, confirmDialog } = useConfirm()`, put {confirmDialog} in the
 * page, then `if (!(await confirm({ title, yes }))) return`.
 */
export function useConfirm() {
  const t = useT()
  const [question, setQuestion] = React.useState<Question | null>(null)
  const [open, setOpen] = React.useState(false)
  const answer = React.useRef<((ok: boolean) => void) | null>(null)

  const confirm = React.useCallback(
    (q: Question) =>
      new Promise<boolean>((resolve) => {
        answer.current?.(false)
        answer.current = resolve
        setQuestion(q)
        setOpen(true)
      }),
    []
  )

  const reply = (ok: boolean) => {
    setOpen(false)
    answer.current?.(ok)
    answer.current = null
  }

  const confirmDialog = (
    <Dialog open={open} onOpenChange={(next) => !next && reply(false)}>
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="pr-0">{question?.title}</DialogTitle>
          {question?.text && <DialogDescription>{question.text}</DialogDescription>}
        </DialogHeader>
        <DialogFooter className="sm:grid">
          <Button type="button" variant="outline" onClick={() => reply(false)}>
            {question?.no ?? t.common.cancel}
          </Button>
          <Button type="button" variant={question?.danger ? "danger" : "default"} onClick={() => reply(true)}>
            {question?.yes}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  return { confirm, confirmDialog }
}
