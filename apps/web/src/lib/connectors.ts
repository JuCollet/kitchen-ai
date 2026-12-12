/**
 * Adding Kitchen to an AI app. Checked on 12 December 2026:
 * - Claude opens its "add custom connector" dialog with the name and URL prefilled from these
 *   query parameters: the "custom connector install link", documented by Anthropic
 *   (claude.com/docs/connectors/building/directory-vs-custom).
 * - ChatGPT has no prefill link, and custom MCP servers are limited to Business, Enterprise and
 *   Edu workspaces, on the web: the URL is copied and its Plugins page opened.
 * - Muse (Meta) has no link and no URL field: the person asks Muse, in chat, to create the
 *   connector, so the card copies that request.
 * - Gemini is not offered: its custom apps are limited to US personal accounts, in English.
 */

/** Kitchen's MCP endpoint: the site and the API share one domain. */
export function mcpUrl(origin: string = window.location.origin): string {
  return `${origin}/mcp`
}

export function claudeConnectorLink(url: string, name = 'Kitchen'): string {
  const params = new URLSearchParams({
    modal: 'add-custom-connector',
    connectorName: name,
    connectorUrl: url,
  })
  return `https://claude.ai/customize/connectors?${params}`
}

/** "Plugins" page, where "+" then "Add custom MCP server" takes the URL. */
export const CHATGPT_PLUGINS_URL = 'https://chatgpt.com/plugins'
