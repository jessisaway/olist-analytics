"""Carrega os CSVs da Olist em tabelas temporárias, sem alterar a origem."""

from pathlib import Path

import duckdb

from src.validation.check_raw_files import raw_csv_paths


def load_raw(connection: duckdb.DuckDBPyConnection, raw_dir: Path) -> None:
    """Lê os nove CSVs como texto e rejeita linhas malformadas."""
    paths = raw_csv_paths(raw_dir)
    missing = [path.name for path in paths if not path.is_file()]
    if missing:
        raise FileNotFoundError(f"CSVs ausentes em {raw_dir}: {', '.join(missing)}")

    for path in paths:
        name = path.stem.removeprefix("olist_").removesuffix("_dataset")
        connection.execute(
            f"""
            CREATE TEMP TABLE raw_{name} AS
            SELECT *
            FROM read_csv(?, header = true, delim = ',', quote = '"', escape = '"',
                          all_varchar = true, nullstr = '', strict_mode = true)
            """,
            [str(path)],
        )
