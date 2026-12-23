"""Valida a fotografia publicada localmente a partir das consultas aprovadas."""

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

from src.analytics.run_analytics import run_analytics
from src.modeling.build_model import MODEL_DIR, PROJECT_DIR

spec = importlib.util.spec_from_file_location(
    "prepare_executive_data", PROJECT_DIR / "tools" / "figma-plugin" / "prepare_executive_data.py"
)
prepare = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prepare)


@unittest.skipUnless((MODEL_DIR / "fct_orders.parquet").is_file(), "Modelo local indisponível")
class ExecutiveSnapshotTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.snapshot = prepare.build_snapshot(run_analytics())

    def test_fotografia_real_e_lacunas(self):
        data = self.snapshot
        self.assertEqual(data["totals"], {
            "sold_cents": 1322149811, "orders_placed": 99441, "orders_delivered": 96478,
            "priced_orders": 96478, "ticket_cents": 13704,
        })
        self.assertEqual(len(data["months"]), 26)
        self.assertEqual(sum(row["sold_cents"] or 0 for row in data["months"]), data["totals"]["sold_cents"])
        missing = [row["key"] for row in data["months"] if row["sold_cents"] is None]
        self.assertEqual(missing, [201611, 201809, 201810])
        self.assertEqual(sum(row["placed"] for row in data["months"]
                             if row["coverage"] == "baixa_cobertura_observada"), 349)
        self.assertAlmostEqual(data["growth"]["value_growth"] * 100, 141.13, places=2)
        self.assertAlmostEqual(data["growth"]["volume_share"] * 100, 99.16, places=2)
        self.assertAlmostEqual(data["growth"]["ticket_share"] * 100, 0.84, places=2)
        self.assertEqual(data["categories"][0]["sold_cents"], 123313172)
        self.assertAlmostEqual(data["categories"][-1]["cumulative_share"] * 100, 39.83, places=2)
        self.assertEqual([row["label"] for row in data["states"]], ["SP", "RJ", "MG", "RS", "PR"])
        self.assertEqual(data["states"][0]["sold_cents"], 506763316)

    def test_empacotamento_reproduzivel_sem_rede(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            manifest_path = prepare.write_local_plugin(self.snapshot, output)
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            self.assertEqual(manifest["networkAccess"]["allowedDomains"], ["none"])
            self.assertEqual([item["command"] for item in manifest["menu"]], ["test", "design", "executive"])
            code = output / manifest["main"]
            first = code.read_bytes()
            self.assertIn(b"const EXECUTIVE_SNAPSHOT =", first)
            self.assertIn(b"function runExecutive", first)
            prepare.write_local_plugin(self.snapshot, output)
            self.assertEqual(code.read_bytes(), first)


if __name__ == "__main__":
    unittest.main()
