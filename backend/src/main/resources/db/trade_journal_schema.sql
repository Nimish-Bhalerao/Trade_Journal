CREATE DATABASE IF NOT EXISTS trade_journal
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE trade_journal;

CREATE TABLE IF NOT EXISTS trades (
    trade_id       BIGINT         NOT NULL AUTO_INCREMENT,
    symbol         VARCHAR(64)    NOT NULL COMMENT 'Trading symbol fetched from external NSE API',
    segment        VARCHAR(16)    NOT NULL COMMENT 'FNO or EQUITY',
    position_side  VARCHAR(16)    NOT NULL COMMENT 'LONG or SHORT',
    position_size  BIGINT         NOT NULL COMMENT 'Quantity traded',
    trade_date     DATE           NOT NULL COMMENT 'Date of trade',
    entry_datetime DATETIME(6)    NOT NULL COMMENT 'Entry date and time',
    entry_price    DECIMAL(15, 4) NOT NULL COMMENT 'Average entry price',
    exit_datetime  DATETIME(6)    NULL     COMMENT 'Exit date and time (nullable for open trades)',
    exit_price     DECIMAL(15, 4) NULL     COMMENT 'Average exit price (nullable for open trades)',
    entry_reason   TEXT           NOT NULL COMMENT 'Logic behind entering the trade',
    expectation    TEXT           NOT NULL COMMENT 'What you expect from the trade',
    exit_reason    TEXT           NULL     COMMENT 'Why you exited the trade (nullable for open trades)',
    tax            DECIMAL(15, 4) NULL     COMMENT 'Applicable statutory charges',
    PRIMARY KEY (trade_id),
    INDEX idx_trades_symbol (symbol),
    INDEX idx_trades_trade_date (trade_date),
    INDEX idx_trades_segment (segment),
    CONSTRAINT chk_trades_segment CHECK (segment IN ('FNO', 'EQUITY')),
    CONSTRAINT chk_trades_position_side CHECK (position_side IN ('LONG', 'SHORT')),
    CONSTRAINT chk_trades_position_size CHECK (position_size > 0),
    CONSTRAINT chk_trades_entry_price CHECK (entry_price > 0),
    CONSTRAINT chk_trades_exit_price CHECK (exit_price IS NULL OR exit_price > 0),
    CONSTRAINT chk_trades_tax CHECK (tax IS NULL OR tax >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
