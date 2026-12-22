import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { todayDateValue } from '../utils/tradeUtils'

vi.mock('canvas-confetti', () => ({
  default: vi.fn(),
}))

const TODAY = todayDateValue()

const SAMPLE_TRADES = [
  {
    trade_id: 1,
    symbol: 'RELIANCE',
    segment: 'EQUITY',
    position_side: 'LONG',
    position_size: 10,
    trade_date: TODAY,
    entry_datetime: `${TODAY}T09:30:00`,
    entry_price: 1200,
    exit_datetime: `${TODAY}T15:05:00`,
    exit_price: 1260,
    entry_reason: 'VWAP pullback with volume spike',
    expectation: 'Target 1260',
    exit_reason: 'Target hit',
    tax: 25,
    status: 'CLOSED',
    gross_pnl: 600,
    net_pnl: 575,
    return_percent: 4.79,
  },
  {
    trade_id: 2,
    symbol: 'NIFTY',
    segment: 'FNO',
    position_side: 'SHORT',
    position_size: 65,
    trade_date: TODAY,
    entry_datetime: `${TODAY}T10:15:00`,
    entry_price: 200,
    exit_datetime: `${TODAY}T12:00:00`,
    exit_price: 220,
    entry_reason: 'Resistance rejection',
    expectation: 'Move to 170',
    exit_reason: 'Stop loss hit',
    tax: 50,
    status: 'CLOSED',
    gross_pnl: -1300,
    net_pnl: -1350,
    return_percent: -10.38,
  },
]

describe('App Dashboard and SPA navigation', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            content: SAMPLE_TRADES,
            page: 0,
            size: 100,
            total_elements: 2,
            total_pages: 1,
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        ),
      ),
    )
  })

  it('renders dashboard layout and redirects to Analyze page via Analyze Trades button', async () => {
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('RELIANCE')).toBeInTheDocument()
      expect(screen.getByText('NIFTY')).toBeInTheDocument()
    })

    // Sidebar + Dashboard sections match design
    expect(screen.getAllByText(/Trade Journal/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Nimish/i, { selector: 'h2' })).toBeInTheDocument()
    expect(screen.getByText("Today's P&L")).toBeInTheDocument()
    expect(screen.getByText('Log a Trade')).toBeInTheDocument()
    expect(screen.getByText("Today's Trades")).toBeInTheDocument()
    expect(screen.getByText('Performance Summary')).toBeInTheDocument()

    // Sidebar starts minimized by default; expand / collapse toggle works
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }))
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()

    // Click Analyze Trades button -> navigates to /analyze
    fireEvent.click(screen.getByRole('button', { name: /Analyze Trades/i }))

    await waitFor(() => {
      expect(window.location.pathname).toBe('/analyze')
      expect(screen.getByText('Trade Performance Analyzer')).toBeInTheDocument()
    })

    // Verify sorting controls on Analyze page
    expect(screen.getAllByRole('button', { name: 'Profit' }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('button', { name: 'Loss' }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('button', { name: 'P&L %' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Capital Used' })).toBeInTheDocument()

    // Back to Dashboard works
    fireEvent.click(screen.getByRole('button', { name: /Back to Dashboard/i }))
    await waitFor(() => {
      expect(window.location.pathname).toBe('/')
      expect(screen.getByText('Log a Trade')).toBeInTheDocument()
    })
  }, 15000)

  it('starts strategy and expectation blank without placeholders and clears them after saving a trade', async () => {
    const tradesDb = [...SAMPLE_TRADES]
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, options = {}) => {
        const method = (options.method || 'GET').toUpperCase()
        if (String(url).includes('/api/symbols/search')) {
          return new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        }
        if (String(url).includes('/api/trades') && method === 'POST') {
          const body = JSON.parse(options.body)
          const created = {
            trade_id: 3,
            ...body,
            status: 'CLOSED',
            gross_pnl: 650,
            net_pnl: 650,
            return_percent: 10,
          }
          tradesDb.unshift(created)
          return new Response(JSON.stringify(created), {
            status: 201,
            headers: { 'content-type': 'application/json' },
          })
        }
        return new Response(
          JSON.stringify({
            content: tradesDb,
            page: 0,
            size: 100,
            total_elements: tradesDb.length,
            total_pages: 1,
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        )
      }),
    )

    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('RELIANCE')).toBeInTheDocument()
    })

    const strategyInput = screen.getByLabelText('Strategy / Entry Reason')
    const expectationInput = screen.getByLabelText('Expectation')

    expect(strategyInput).toHaveValue('')
    expect(expectationInput).toHaveValue('')
    expect(strategyInput.getAttribute('placeholder')).toBeNull()
    expect(expectationInput.getAttribute('placeholder')).toBeNull()

    fireEvent.change(screen.getByPlaceholderText('NIFTY, BANKNIFTY...'), {
      target: { value: 'BANKNIFTY' },
    })
    fireEvent.change(screen.getByPlaceholderText('120'), {
      target: { value: '150' },
    })
    fireEvent.change(screen.getByPlaceholderText('85'), {
      target: { value: '140' },
    })
    fireEvent.change(strategyInput, {
      target: { value: 'VWAP rejection' },
    })
    fireEvent.change(expectationInput, {
      target: { value: '10 point capture' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Save Trade/i }))

    await waitFor(() => {
      expect(strategyInput).toHaveValue('')
      expect(expectationInput).toHaveValue('')
    })
    expect(screen.getByPlaceholderText('NIFTY, BANKNIFTY...')).toHaveValue('')
    expect(screen.getByPlaceholderText('120')).toHaveValue(null)
    expect(screen.getByPlaceholderText('85')).toHaveValue(null)
  })

  it('uses toggle buttons for Segment, Position, and Status enums on Quick Entry', async () => {
    let savedPayload = null
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, options = {}) => {
        const method = (options.method || 'GET').toUpperCase()
        if (String(url).includes('/api/symbols/search')) {
          return new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        }
        if (String(url).includes('/api/trades') && method === 'POST') {
          savedPayload = JSON.parse(options.body)
          return new Response(
            JSON.stringify({
              trade_id: 4,
              ...savedPayload,
              status: 'OPEN',
              gross_pnl: null,
              net_pnl: null,
              return_percent: null,
            }),
            { status: 201, headers: { 'content-type': 'application/json' } },
          )
        }
        return new Response(
          JSON.stringify({
            content: SAMPLE_TRADES,
            page: 0,
            size: 100,
            total_elements: SAMPLE_TRADES.length,
            total_pages: 1,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }),
    )

    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('RELIANCE')).toBeInTheDocument()
    })

    const segmentGroup = screen.getByRole('group', { name: 'Segment' })
    const positionGroup = screen.getByRole('group', { name: 'Position' })
    const statusGroup = screen.getByRole('group', { name: 'Status' })

    const fnoBtn = within(segmentGroup).getByRole('button', { name: 'F&O' })
    const equityBtn = within(segmentGroup).getByRole('button', { name: 'Equity' })
    const longBtn = within(positionGroup).getByRole('button', { name: 'Long' })
    const shortBtn = within(positionGroup).getByRole('button', { name: 'Short' })
    const closedBtn = within(statusGroup).getByRole('button', { name: 'Closed' })
    const openBtn = within(statusGroup).getByRole('button', { name: 'Open' })

    expect(fnoBtn).toHaveAttribute('aria-pressed', 'true')
    expect(equityBtn).toHaveAttribute('aria-pressed', 'false')
    expect(shortBtn).toHaveAttribute('aria-pressed', 'true')
    expect(longBtn).toHaveAttribute('aria-pressed', 'false')
    expect(closedBtn).toHaveAttribute('aria-pressed', 'true')
    expect(openBtn).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(equityBtn)
    fireEvent.click(longBtn)
    fireEvent.click(openBtn)

    expect(equityBtn).toHaveAttribute('aria-pressed', 'true')
    expect(longBtn).toHaveAttribute('aria-pressed', 'true')
    expect(openBtn).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByPlaceholderText('Open')).toBeDisabled()

    fireEvent.change(screen.getByPlaceholderText('RELIANCE, TCS...'), {
      target: { value: 'TCS' },
    })
    fireEvent.change(screen.getByPlaceholderText('120'), {
      target: { value: '3900' },
    })
    fireEvent.change(screen.getByLabelText('Strategy / Entry Reason'), {
      target: { value: 'Breakout above consolidation' },
    })
    fireEvent.change(screen.getByLabelText('Expectation'), {
      target: { value: 'Hold till 4100' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Save Trade/i }))

    await waitFor(() => {
      expect(savedPayload).not.toBeNull()
    })
    expect(savedPayload).toMatchObject({
      symbol: 'TCS',
      segment: 'EQUITY',
      position_side: 'LONG',
      exit_price: null,
      exit_datetime: null,
    })
  })
})
