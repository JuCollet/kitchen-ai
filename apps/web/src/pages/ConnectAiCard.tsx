import { Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChatGptIcon, ClaudeIcon } from '@/components/AiIcons'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { CHATGPT_PLUGINS_URL, claudeConnectorLink, mcpUrl } from '@/lib/connectors'

type Ai = 'claude' | 'chatgpt' | 'muse'

/**
 * "Connect your AI": one button per AI app, each opening a dialog with numbered steps and the
 * action that starts them. Claude gets a link that prefills its connector dialog; ChatGPT has
 * none, so Kitchen's URL is copied and its Plugins page opened; Muse builds connectors in chat,
 * so the request to paste there is copied. The AI app then asks the person to sign in to Kitchen
 * and to allow it (/consent).
 */
export function ConnectAiCard() {
  const { t } = useTranslation()
  const url = mcpUrl()
  const [copied, setCopied] = useState<string | null>(null)

  function copy(text: string, what: string) {
    // Not awaited: a new tab must open within the click, or browsers block it.
    navigator.clipboard.writeText(text).then(
      () => setCopied(what),
      () => setCopied(null),
    )
  }

  function copyAndOpen(page: string) {
    copy(url, 'chatgpt')
    window.open(page, '_blank', 'noopener,noreferrer')
  }

  const steps = (ai: Ai) => [1, 2, 3, 4].map((n) => t(`connect.${ai}.step${n}`))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('connect.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <p className="text-sm text-muted-foreground">{t('connect.intro')}</p>
        <div className="flex flex-col items-center gap-2.5">
          <ConnectDialog
            trigger={
              <Button variant="claude" size="sm">
                <ClaudeIcon className="size-4" />
                {t('connect.claude.button')}
              </Button>
            }
            title={t('connect.claude.title')}
            steps={steps('claude')}
          >
            <Button asChild variant="claude" size="sm">
              <a href={claudeConnectorLink(url)} target="_blank" rel="noopener noreferrer">
                <ClaudeIcon className="size-4" />
                {t('connect.claude.open')}
              </a>
            </Button>
          </ConnectDialog>
          <ConnectDialog
            trigger={
              <Button variant="chatgpt" size="sm">
                <ChatGptIcon className="size-4" />
                {t('connect.chatgpt.button')}
              </Button>
            }
            title={t('connect.chatgpt.title')}
            note={t('connect.chatgpt.note')}
            steps={steps('chatgpt')}
          >
            <Button variant="chatgpt" size="sm" onClick={() => copyAndOpen(CHATGPT_PLUGINS_URL)}>
              <ChatGptIcon className="size-4" />
              {copied === 'chatgpt' ? t('account.copied') : t('connect.chatgpt.copyAndOpen')}
            </Button>
            <code className="rounded-md bg-muted px-2 py-1 text-xs break-all">{url}</code>
          </ConnectDialog>
          <ConnectDialog
            trigger={
              <Button variant="muse" size="sm">
                <Sparkles className="size-4" aria-hidden="true" />
                {t('connect.muse.button')}
              </Button>
            }
            title={t('connect.muse.title')}
            steps={steps('muse')}
          >
            <Button
              variant="muse"
              size="sm"
              onClick={() => copy(t('connect.muse.instruction', { url }), 'muse')}
            >
              <Sparkles className="size-4" aria-hidden="true" />
              {copied === 'muse' ? t('account.copied') : t('connect.muse.copy')}
            </Button>
          </ConnectDialog>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => copy(url, 'url')}
          className="self-center"
        >
          {copied === 'url' ? t('account.copied') : t('connect.copyUrl')}
        </Button>
      </CardContent>
    </Card>
  )
}

function ConnectDialog({
  trigger,
  title,
  note,
  steps,
  children,
}: {
  trigger: ReactNode
  title: string
  note?: string
  steps: string[]
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        closeLabel={t('connect.close')}
        // Without a note, no description: tell Radix so it does not warn.
        {...(note ? {} : { 'aria-describedby': undefined })}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {note && <DialogDescription>{note}</DialogDescription>}
        </DialogHeader>
        <ol className="flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={index} className="flex gap-3 text-sm">
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold"
              >
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-col items-center gap-2">{children}</div>
      </DialogContent>
    </Dialog>
  )
}
