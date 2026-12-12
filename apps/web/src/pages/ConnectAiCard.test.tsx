import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { ConnectAiCard } from './ConnectAiCard'

describe('ConnectAiCard', () => {
  const writeText = vi.fn<(text: string) => Promise<void>>()
  const open = vi.fn()

  beforeEach(async () => {
    await i18n.changeLanguage('en')
    writeText.mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    vi.stubGlobal('open', open)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    writeText.mockReset()
    open.mockReset()
  })

  it('shows only one button per AI, without instructions', () => {
    render(<ConnectAiCard />)
    for (const name of ['Add to Claude', 'Add to ChatGPT', 'Add to Muse']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText(/Gemini/)).not.toBeInTheDocument()
  })

  it('opens the Claude steps, with a link that prefills Kitchen, in a new tab', () => {
    render(<ConnectAiCard />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to Claude' }))

    const dialog = screen.getByRole('dialog', { name: 'Add Kitchen to Claude' })
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(4)
    const link = within(dialog).getByRole('link', { name: 'Open Claude' })
    const href = new URL(link.getAttribute('href')!)
    expect(href.hostname).toBe('claude.ai')
    expect(href.searchParams.get('connectorName')).toBe('Kitchen')
    expect(href.searchParams.get('connectorUrl')).toBe(`${window.location.origin}/mcp`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('opens the ChatGPT steps, which copy the URL and open its Plugins page', async () => {
    render(<ConnectAiCard />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to ChatGPT' }))

    const dialog = screen.getByRole('dialog', { name: 'Add Kitchen to ChatGPT' })
    expect(dialog).toHaveAccessibleDescription(/Business, Enterprise and Edu/)
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Copy the address and open ChatGPT' }),
    )
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/mcp`)
    expect(open).toHaveBeenCalledWith(
      'https://chatgpt.com/plugins',
      '_blank',
      'noopener,noreferrer',
    )
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Copied' })).toBeInTheDocument(),
    )
  })

  it('opens the Muse steps, which copy the request to paste in chat', async () => {
    render(<ConnectAiCard />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to Muse' }))

    const dialog = screen.getByRole('dialog', { name: 'Add Kitchen to Muse' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Copy the instruction' }))
    expect(writeText).toHaveBeenCalledWith(
      `Create a custom connector for the remote MCP server ${window.location.origin}/mcp (Streamable HTTP, OAuth) and save it as a skill.`,
    )
    expect(open).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Copied' })).toBeInTheDocument(),
    )
  })

  it('closes the steps', () => {
    render(<ConnectAiCard />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to Muse' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('copies the MCP URL from the link at the bottom', async () => {
    render(<ConnectAiCard />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy MCP URL' }))
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/mcp`)
    expect(open).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument())
  })
})
