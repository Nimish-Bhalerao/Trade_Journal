# Trade Journal Backend (Spring Boot + MySQL 8.0)

REST API backend connected to the **`trade_journal`** MySQL 8.0 database for logging Equity and F&O trades, searching symbols from NSE India public master feeds, and computing trade P&L analytics.

## Database Schema (`trade_journal.trades`)

| # | Field | Type | Nullable | Description |
|---|-------|------|----------|-------------|
| 1 | `trade_id` | `BIGINT AUTO_INCREMENT` | No (PK) | Primary key |
| 2 | `symbol` | `VARCHAR(64)` | No | Trading symbol fetched/validated via NSE API |
| 3 | `segment` | `VARCHAR(16)` | No | `FNO` or `EQUITY` |
| 4 | `position_side` | `VARCHAR(16)` | No | `LONG` or `SHORT` |
| 5 | `position_size` | `BIGINT` | No | Quantity traded |
| 6 | `trade_date` | `DATE` | No | Date of trade |
| 7 | `entry_datetime` | `DATETIME(6)` | No | Entry date and time |
| 8 | `entry_price` | `DECIMAL(15,4)` | No | Average entry price |
| 9 | `exit_datetime` | `DATETIME(6)` | Yes | Exit date and time (null while open) |
| 10 | `exit_price` | `DECIMAL(15,4)` | Yes | Average exit price (null while open) |
| 11 | `entry_reason` | `TEXT` | No | Logic behind entering the trade |
| 12 | `expectation` | `TEXT` | No | What you expect from the trade |
| 13 | `exit_reason` | `TEXT` | Yes | Why you exited the trade |
| 14 | `tax` | `DECIMAL(15,4)` | Yes | Applicable statutory charges |

DDL script: [`src/main/resources/db/trade_journal_schema.sql`](src/main/resources/db/trade_journal_schema.sql)

## Configuration

Copy `.env.example` or export environment variables before starting:

```powershell
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_NAME="trade_journal"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
```

The JDBC URL includes `createDatabaseIfNotExist=true`, so MySQL creates `trade_journal` automatically if the configured user has privileges, and Hibernate creates/updates the `trades` table on startup.

## Running

```powershell
cd backend
$env:JAVA_HOME="C:\Program Files\Java\jdk-26.0.2.1"
.\mvnw.cmd spring-boot:run
```

Run the test suite:

```powershell
cd backend
$env:JAVA_HOME="C:\Program Files\Java\jdk-26.0.2.1"
.\mvnw.cmd test
```

## API Endpoints

### Trades (`/api/trades`)

- `POST /api/trades` (`?validate_symbol=true|false`) — Log an open or closed trade
- `GET /api/trades` (`?symbol=&segment=&position_side=&status=&from_date=&to_date=&page=0&size=20&sort_by=trade_date&sort_dir=desc`) — Filter and paginate trades
- `GET /api/trades/{trade_id}` — Fetch single trade
- `PUT /api/trades/{trade_id}` — Update trade fields
- `PATCH /api/trades/{trade_id}/close` — Close an open trade (`exit_datetime`, `exit_price`, `exit_reason`, `tax`)
- `DELETE /api/trades/{trade_id}` — Delete trade
- `GET /api/trades/summary` (same filter params as list) — Total/open/closed counts, win rate, gross & net P&L, tax totals, and segment breakdown

### NSE Symbol Lookup (`/api/symbols`)

- `GET /api/symbols/search?q=RELIANCE&segment=EQUITY&limit=20` — Search live NSE Equity & F&O master lists
- `GET /api/symbols/{symbol}?segment=FNO` — Get exact NSE symbol details (including F&O lot size)
- `POST /api/symbols/refresh` — Force refresh of cached NSE symbol feeds
