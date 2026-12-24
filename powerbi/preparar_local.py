"""Prepara uma cópia local do PBIP com a origem dos Parquets configurada."""

import argparse
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]
PROJECT = "Olist Analytics"
PLACEHOLDER = '"CONFIGURE_PASTA_MODELO"'


def prepare_project(source: Path, local_name: str) -> Path:
    source = source.resolve(strict=True)
    if not source.is_dir():
        raise ValueError("A origem precisa ser uma pasta.")
    if not local_name or not all(char.isascii() and (char.isalnum() or char in "-_") for char in local_name):
        raise ValueError("Use apenas letras, números, hífen ou sublinhado no nome da cópia.")

    project = ROOT / "powerbi"
    model = f"{PROJECT}.SemanticModel"
    report = f"{PROJECT}.Report"
    definition = Path(model) / "definition"
    tables = sorted((project / definition / "tables").glob("*.tmdl"))
    missing = [f"{table.stem}.parquet" for table in tables if not (source / f"{table.stem}.parquet").is_file()]
    if missing:
        raise ValueError("Parquets ausentes: " + ", ".join(missing))
    parameter = definition / "expressions.tmdl"
    expression = (project / parameter).read_text(encoding="utf-8")
    if expression.count(PLACEHOLDER) != 1:
        raise ValueError("O valor de referência de PastaModelo foi alterado.")
    # Em M, aspas são duplicadas e sequências iniciadas por #( precisam de escape.
    escaped = str(source).replace("#(", "#(#)(").replace('"', '""')

    ignored_root = ROOT / ".tools"
    ignored_root.mkdir(exist_ok=True)
    destination = ignored_root / local_name
    if destination.exists():
        raise FileExistsError(f"Já existe uma cópia em {destination}. Use --nome para criar outra.")
    pbip = f"{PROJECT}.pbip"
    with TemporaryDirectory(dir=ignored_root) as temporary:
        staging = Path(temporary) / "projeto"
        staging.mkdir()
        for directory in (report, model):
            shutil.copytree(
                project / directory,
                staging / directory,
                ignore=shutil.ignore_patterns(".pbi", "*.abf", "localSettings.json", "unappliedChanges.json"),
            )
        shutil.copyfile(project / pbip, staging / pbip)
        (staging / parameter).write_text(
            expression.replace(PLACEHOLDER, f'"{escaped}"'), encoding="utf-8"
        )
        staging.rename(destination)
    return destination / pbip


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origem", type=Path, default=ROOT / "data/processed/model")
    parser.add_argument("--nome", default="powerbi-local", help="Nome da cópia em .tools")
    options = parser.parse_args()
    try:
        print(prepare_project(options.origem, options.nome))
    except (OSError, ValueError) as exc:
        parser.exit(1, f"Erro ao preparar a cópia local. {exc}\n")


if __name__ == "__main__":
    main()
