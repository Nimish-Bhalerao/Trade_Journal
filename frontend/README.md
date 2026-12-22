# Trade Journal Frontend (React + Vite + Tailwind + Framer Motion)

Obsidian dark trading-terminal frontend for the Spring Boot `trade_journal` backend.

## Features

- **Animated Terminal Dashboard**: Spring-interpolated Net P&L, Win Rate SVG ring gauge, position split bar, segment comparison (`EQUITY` vs `F&O`), and interactive cumulative Net P&L equity curve.
- **Live NSE Symbol Autocomplete**: Searches live Equity & F&O symbols via `/api/symbols/search`, displays company/underlying name, ISIN, and one-click F&O lot-size autofill, plus manual NSE sync (`/api/symbols/refresh`).
- **Full 14-Field Trade Lifecycle**: Slide-over drawer for logging open or closed trades (`trade_id`, `symbol`, `segment`, `position_side`, `position_size`, `trade_date`, `entry_datetime`, `entry_price`, `exit_datetime`, `exit_price`, `entry_reason`, `expectation`, `exit_reason`, `tax`) with live projected P&L preview.
- **Close Position Flow**: Focused exit modal with projected P&L and celebratory confetti burst when closing profitable trades.
- **Ledger & Card Views**: Shared-layout animated filter pills, sort controls, date filters, keyboard shortcuts (`N` new trade, `/` search, `Esc` close), and journal detail modal.

## Running Locally

### 1. Start the Backend (`localhost:8080`)

Ensure MySQL 8.0 (`MySQL80`) is running, then open a terminal from the repository root (`Trade_Journal/`):

```powershell
cd backend
$env:JAVA_HOME="C:\Program Files\Java\jdk-26.0.2.1"
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_NAME="trade_journal"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="root"
.\mvnw.cmd spring-boot:run
```

The backend automatically creates the `trade_journal` database (if missing) and updates the `trades` table on startup. See [`../backend/README.md`](../backend/README.md) for full backend configuration and API reference.

### 2. Start the Frontend (`localhost:5173`)

In a second terminal from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Vite proxies `/api/*` automatically to `http://localhost:8080` (configured in `vite.config.js`).

## Testing & Build

```powershell
npm test
npm run lint
npm run build
```
