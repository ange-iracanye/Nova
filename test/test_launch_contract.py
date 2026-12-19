import unittest
from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[1]


class LaunchContractTests(unittest.TestCase):
    def test_required_brand_assets_exist(self):
        self.assertTrue((ROOT / "frontend/public/brand/nova-logo.svg").exists())
        self.assertTrue((ROOT / "frontend/src/config/brand.js").exists())
        self.assertTrue((ROOT / "frontend/src/components/NovaLogo.jsx").exists())

    def test_chat_page_exists_and_is_not_replaced_by_landing_page(self):
        chat = ROOT / "frontend/src/pages/Chat.jsx"
        self.assertTrue(chat.exists())
        self.assertGreater(chat.stat().st_size, 10_000)

    def test_launch_document_exists(self):
        self.assertTrue((ROOT / "docs/V1_PUBLIC_LAUNCH.md").exists())
        self.assertTrue((ROOT / "docs/PERFORMANCE_V1.md").exists())

    def test_render_disables_public_demo_and_docs(self):
        config = yaml.safe_load((ROOT / "render.yaml").read_text(encoding="utf-8"))
        api = next(service for service in config["services"] if service.get("name") == "nova-api")
        env = {item["key"]: item.get("value") for item in api.get("envVars", [])}
        self.assertEqual(env.get("NOVA_ENABLE_DEMO"), "false")
        self.assertEqual(env.get("NOVA_ENABLE_DOCS"), "false")

    def test_frontend_has_production_metadata(self):
        index = (ROOT / "frontend/index.html").read_text(encoding="utf-8")
        self.assertIn("nova-logo.svg", index)
        self.assertIn("Nova AI", index)
        self.assertIn("description", index)


if __name__ == "__main__":
    unittest.main()


def test_render_frontend_build_uses_clean_lockfile_install():
    config = yaml.safe_load((ROOT / "render.yaml").read_text(encoding="utf-8"))
    frontend = next(service for service in config["services"] if service.get("name") == "nova-frontend")
    command = frontend.get("buildCommand", "")
    assert "npm ci" in command
    assert "npm install" not in command
