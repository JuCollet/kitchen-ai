import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import { ChatGptIcon, ClaudeIcon } from '@/components/AiIcons'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CHATGPT_PLUGINS_URL, claudeConnectorLink, mcpUrl } from '@/lib/connectors'

/**
 * "Connect your AI": one button per AI app. Claude gets a link that prefills its connector
 * dialog; ChatGPT has none, so its button copies Kitchen's URL and opens the right page; Muse
 * builds connectors in chat, so its button copies the request to paste there. The AI app then
 * asks the person to sign in to Kitchen and to allow it (/consent).
 */
export function ConnectAiCard() {
  const { t } = useTranslation()
  const url = mcpUrl()
  const [copied, setCopied] = useState<'url' | 'muse' | null>(null)

  function copy(text: string, what: 'url' | 'muse') {
    // Not awaited: the new tab must open within the click, or browsers block it.
    navigator.clipboard.writeText(text).then(
      () => setCopied(what),
      () => setCopied(null),
    )
  }

  function copyAndOpen(page: string) {
    copy(url, 'url')
    window.open(page, '_blank', 'noopener,noreferrer')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('connect.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <p className="text-sm text-muted-foreground">{t('connect.intro')}</p>
        <div className="flex flex-col items-center gap-2.5">
          <Button asChild variant="claude" size="sm">
            <a href={claudeConnectorLink(url)} target="_blank" rel="noopener noreferrer">
              <ClaudeIcon className="size-4" />
              {t('connect.claude')}
            </a>
          </Button>
          <p className="text-xs text-muted-foreground">{t('connect.claudeHint')}</p>
        </div>
        <div className="flex flex-col items-center gap-2.5">
          <Button variant="chatgpt" size="sm" onClick={() => copyAndOpen(CHATGPT_PLUGINS_URL)}>
            <ChatGptIcon className="size-4" />
            {t('connect.chatgpt')}
          </Button>
          <p className="text-xs text-muted-foreground">{t('connect.chatgptHint')}</p>
        </div>
        <div className="flex flex-col items-center gap-2.5">
          <Button
            variant="muse"
            size="sm"
            onClick={() => copy(t('connect.museInstruction', { url }), 'muse')}
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {copied === 'muse' ? t('account.copied') : t('connect.muse')}
          </Button>
          <p className="text-xs text-muted-foreground">{t('connect.museHint')}</p>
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
