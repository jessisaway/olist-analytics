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
        results = run_analytics()
        cls.snapshot = prepare.build_snapshot(results)
        cls.products = prepare.build_products_snapshot(results)
        cls.logistics = prepare.build_logistics_snapshot(results)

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

    def test_produtos_clientes_populacoes_e_rankings(self):
        data = self.products
        totals = data["totals"]
        self.assertEqual(totals["unique_customers"], 93358)
        self.assertEqual(totals["items_sold"], 110197)
        self.assertEqual(totals["single_purchase"], 90557)
        self.assertEqual(totals["recurring_customers"], 2801)
        self.assertAlmostEqual(totals["recurrence_rate"] * 100, 3.00, places=2)
        self.assertAlmostEqual(totals["purchase_frequency"], 1.0334, places=4)
        self.assertEqual(totals["value_per_customer_cents"], 14162)
        self.assertEqual(totals["single_purchase"] + totals["recurring_customers"], totals["unique_customers"])
        self.assertAlmostEqual(totals["single_share"] + totals["recurrence_rate"], 1.0)
        self.assertEqual([row["label"] for row in data["categories"]], [
            "Cama, mesa e banho", "Beleza e saúde", "Esporte e lazer",
            "Móveis e decoração", "Informática e acessórios",
        ])
        self.assertEqual([row["items_sold"] for row in data["categories"]], [10953, 9465, 8431, 8160, 7644])
        self.assertEqual([row["value_rank"] for row in data["categories"]], [3, 1, 4, 6, 5])
        self.assertEqual(data["watches"]["value_rank"], 2)
        self.assertEqual(data["watches"]["item_rank"], 7)
        self.assertEqual(data["concentration"]["groups"], 74)
        self.assertAlmostEqual(data["concentration"]["top5_share"] * 100, 39.83, places=2)
        self.assertAlmostEqual(data["concentration"]["top18_share"] * 100, 81.29, places=2)
        self.assertAlmostEqual(sum(data["concentration"][key] for key in (
            "top5_share", "middle_share", "remaining_share")), 1.0)
        self.assertEqual([(row["orders"], row["customers"], row["value_per_customer_cents"])
                          for row in data["profile"]], [(1, 90557, 13796), (2, 2573, 24535), (3, 181, 36450)])
        self.assertEqual(data["period"], {"start": "set/2016", "end": "out/2018"})

    def test_logistica_satisfacao_populacoes_e_distribuicoes(self):
        data = self.logistics
        delivery, satisfaction = data["delivery"], data["satisfaction"]
        self.assertEqual((delivery["delivered_orders"], delivery["eligible_orders"],
                          delivery["missing_dates"], delivery["inconsistent_dates"]),
                         (96478, 96447, 8, 23))
        self.assertEqual((delivery["early"], delivery["on_estimated_day"], delivery["late"], delivery["on_time"]),
                         (88621, 1292, 6534, 89913))
        self.assertAlmostEqual(delivery["avg_delivery_days"], 12.50, places=2)
        self.assertEqual((delivery["median_delivery_days"], delivery["p95_delivery_days"]), (10, 29))
        self.assertAlmostEqual(delivery["avg_late_days"], 10.62, places=2)
        self.assertEqual(delivery["median_late_days"], 7)
        self.assertAlmostEqual(delivery["on_time_rate"] * 100, 93.23, places=2)
        self.assertAlmostEqual(delivery["late_rate"] * 100, 6.77, places=2)
        self.assertEqual((satisfaction["reviews"], satisfaction["reviewed_orders"]), (99224, 98673))
        self.assertAlmostEqual(satisfaction["review_coverage"] * 100, 99.23, places=2)
        self.assertAlmostEqual(satisfaction["avg_score"], 4.0864, places=4)
        self.assertAlmostEqual(satisfaction["negative_rate"] * 100, 14.69, places=2)
        self.assertEqual([(row["eligible"], row["reviews"]) for row in data["bands"]],
                         [(89913, 89921), (1870, 1856), (1802, 1756), (1478, 1452), (1384, 1345)])
        self.assertEqual([round(row["negative_rate"] * 100, 2) for row in data["bands"]],
                         [9.27, 32.17, 67.65, 80.03, 78.29])
        self.assertEqual(sum(row["eligible"] for row in data["bands"]), delivery["eligible_orders"])
        self.assertEqual(sum(row["reviews"] for row in data["bands"][1:]), data["comparison"]["late"]["reviews"])
        self.assertAlmostEqual(data["comparison"]["ratio"], 6.73, places=2)
        self.assertAlmostEqual(data["comparison"]["difference"] * 100, 53.14, places=2)
        self.assertEqual([(row["uf"], row["eligible"], row["late"]) for row in data["states"]],
                         [("AL", 397, 85), ("MA", 717, 125), ("RJ", 12349, 1495), ("SP", 40480, 1820)])
        self.assertAlmostEqual(data["regional"]["rj_late_share"] * 100, 22.88, places=2)
        self.assertAlmostEqual(data["regional"]["rj_value_share"] * 100, 13.31, places=2)
        self.assertEqual([row["orders"] for row in data["distribution"]], [30677, 37975, 16168, 6898, 4729])
        self.assertEqual(sum(row["orders"] for row in data["distribution"]), delivery["eligible_orders"])
        self.assertEqual([row["reviews"] for row in data["ratings"]], [11424, 3151, 8179, 19142, 57328])
        self.assertEqual(sum(row["reviews"] for row in data["ratings"]), satisfaction["reviews"])


    def test_empacotamento_reproduzivel_sem_rede(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            manifest_path = prepare.write_local_plugin(self.snapshot, output, products_snapshot=self.products,
                                                       logistics_snapshot=self.logistics)
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            self.assertEqual(manifest["networkAccess"]["allowedDomains"], ["none"])
            self.assertEqual([item["command"] for item in manifest["menu"]], ["test", "design", "executive", "products", "logistics", "prototype"])
            code = output / manifest["main"]
            first = code.read_bytes()
            self.assertIn(b"const EXECUTIVE_SNAPSHOT =", first)
            self.assertIn(b"function runExecutive", first)
            self.assertIn(b"const PRODUCTS_SNAPSHOT =", first)
            self.assertIn(b"function runProductsClients", first)
            self.assertIn(b"const LOGISTICS_SNAPSHOT =", first)
            self.assertIn(b"function runLogisticsSatisfaction", first)
            self.assertIn(b"function runPrototype", first)
            prepare.write_local_plugin(self.snapshot, output, products_snapshot=self.products,
                                                       logistics_snapshot=self.logistics)
            self.assertEqual(code.read_bytes(), first)


if __name__ == "__main__":
    unittest.main()
