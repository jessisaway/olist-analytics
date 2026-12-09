"""Gera e valida o modelo dimensional local em Parquet."""

from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb

from src.ingestion.load_raw import load_raw
from src.validation.check_raw_files import RAW_DIR
from src.validation.validate_model import (
    PRIMARY_KEYS,
    validate_key,
    validate_model,
    validate_numeric_inputs,
    validate_parquet,
)

PROJECT_DIR = Path(__file__).resolve().parents[2]
SQL_DIR = PROJECT_DIR / "sql"
MODEL_DIR = PROJECT_DIR / "data" / "processed" / "model"
PARQUET_NAMES = {f"{table}.parquet" for table in PRIMARY_KEYS}


def _publish_model(staged: Path, output_dir: Path) -> None:
    """Substitui o conjunto completo, com restauração da versão anterior em caso de falha."""
    backup = output_dir.with_name(f".{output_dir.name}.previous")
    lock = output_dir.with_name(f".{output_dir.name}.lock")
    try:
        lock.touch(exist_ok=False)
    except FileExistsError as error:
        raise RuntimeError(f"Já existe publicação em andamento ou bloqueio pendente: {lock}") from error

    try:
        if backup.exists() or backup.is_symlink():
            raise RuntimeError(f"Preserve ou restaure a publicação anterior antes de continuar: {backup}")
        if output_dir.exists():
            if not output_dir.is_dir() or any(
                path.name not in PARQUET_NAMES or not path.is_file() or path.is_symlink()
                for path in output_dir.iterdir()
            ):
                raise RuntimeError(f"Diretório de saída contém arquivos fora do modelo: {output_dir}")
            output_dir.rename(backup)

        try:
            staged.rename(output_dir)
        except OSError:
            if backup.exists():
                backup.rename(output_dir)
            raise

        if backup.exists():
            for path in backup.iterdir():
                path.unlink()
            backup.rmdir()
    finally:
        lock.unlink()


def build_model(raw_dir: Path = RAW_DIR, output_dir: Path = MODEL_DIR) -> dict:
    """Reconstrói o conjunto local e publica somente arquivos conferidos."""
    parent = output_dir.parent.resolve()
    output_dir = parent / output_dir.name
    if output_dir.resolve() != output_dir:
        raise ValueError(f"A saída deve ser uma pasta direta em {parent}: {output_dir}")
    parent.mkdir(parents=True, exist_ok=True)

    with TemporaryDirectory(prefix=".model-build-", dir=parent) as temp:
        staged = Path(temp) / "model"
        staged.mkdir()
        with duckdb.connect(":memory:") as connection:
            load_raw(connection, raw_dir.resolve())
            validate_numeric_inputs(connection)
            connection.execute((SQL_DIR / "prepare_sources.sql").read_text(encoding="utf-8"))
            validate_key(connection, "stg_category_translation", ("category_key",))
            connection.execute((SQL_DIR / "dimensional_model.sql").read_text(encoding="utf-8"))
            results = validate_model(connection)
            for table, key in PRIMARY_KEYS.items():
                order = ", ".join(key)
                connection.execute(
                    f"COPY (SELECT * FROM {table} ORDER BY {order}) TO ? (FORMAT PARQUET, COMPRESSION SNAPPY)",
                    [str(staged / f"{table}.parquet")],
                )
            validate_parquet(connection, staged)
        _publish_model(staged, output_dir)

    return results


def main() -> None:
    results = build_model()
    for table, count in results["counts"].items():
        print(f"{table}: {count} linhas")
    print(f"Origem, modelo e junções dimensionais reconciliados. Itens: R$ {results['items'][1]:.2f}; "
          f"frete: R$ {results['items'][2]:.2f}; pagamentos: R$ {results['payments'][1]:.2f}.")
    print(f"Parquets validados em {MODEL_DIR}")


if __name__ == "__main__":
    main()
