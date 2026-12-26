# Milestone 1: Database Setup & Connection — Specification

## Goal
Provide a safe SQLite database connection context manager `connect()` in `dhaba/database.py` that always closes the connection, commits on success, and rolls back on any error.

## Requirements
- Open `sqlite3.connect(config.DB_PATH)`.
- Set `db.row_factory = sqlite3.Row` so rows can be accessed by column name.
- Yield `db` inside a `try` block.
- On normal exit, call `db.commit()`.
- On exception, call `db.rollback()` and re-raise the exception.
- In `finally`, always call `db.close()`.
- `create_tables()` uses `connect()` to create `users`, `menu`, `orders` tables and seed the 4 menu items (`chai`, `naan`, `karahi`, `biryani`).

## Acceptance Tests (`tests/test_1_database.py`)
1. `test_menu_is_ready`
2. `test_changes_are_saved`
3. `test_an_error_undoes_the_changes`
4. `test_connection_is_closed`
