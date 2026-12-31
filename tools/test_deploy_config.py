"""Guard: Vercel + Cloudflare Pages deploy config, /say short-links, /mcp endpoint, and CDN guards."""
import json
import pathlib
import unittest

REPO = pathlib.Path(__file__).resolve().parent.parent


class DeployConfigTests(unittest.TestCase):
    def load(self):
        return json.loads((REPO / "vercel.json").read_text(encoding="utf-8"))

    def test_say_rewrite_points_at_word_pages(self):
        self.assertIn(
            {"source": "/say/:slug", "destination": "/word/:slug"},
            self.load().get("rewrites", []),
        )

    def test_mcp_rewrite_points_at_function(self):
        self.assertIn(
            {"source": "/mcp", "destination": "/api/mcp"},
            self.load().get("rewrites", []),
        )

    def test_vercel_ignore_command_guards_storage(self):
        cmd = self.load().get("ignoreCommand", "")
        self.assertIn("git diff --quiet", cmd)
        self.assertIn("docs/", cmd)
        self.assertIn("api/", cmd)
        self.assertIn("vercel.json", cmd)

    def test_vercel_headers_cache_word_and_badge_pages(self):
        sources = {h["source"]: h["headers"] for h in self.load().get("headers", [])}
        for required in ("/word/(.*)", "/zh/(.*)", "/badge/(.*)", "/embed/(.*)", "/robots.txt"):
            self.assertIn(required, sources, f"missing Cache-Control rule for {required}")
            cc = [hdr["value"] for hdr in sources[required] if hdr["key"].lower() == "cache-control"]
            self.assertTrue(cc and "max-age=0" not in cc[0], f"{required} must have positive max-age: {cc}")

    def test_mcp_function_exists(self):
        self.assertTrue((REPO / "api" / "mcp.js").is_file(), "api/mcp.js missing")
        self.assertTrue((REPO / "api" / "mcp-lib.js").is_file(), "api/mcp-lib.js missing")
        self.assertTrue((REPO / "functions" / "mcp.js").is_file(), "functions/mcp.js missing")

    def test_cloudflare_pages_routing_and_headers_exist(self):
        redirects = (REPO / "docs" / "_redirects").read_text(encoding="utf-8")
        headers = (REPO / "docs" / "_headers").read_text(encoding="utf-8")
        self.assertIn("/say/:slug /word/:slug 200", redirects)
        self.assertIn("/word/*", headers)
        self.assertIn("/badge/*", headers)

    def test_daily_game_assets_exist(self):
        self.assertTrue((REPO / "docs" / "daily" / "game.js").is_file(), "docs/daily/game.js missing")
        self.assertTrue((REPO / "docs" / "og-daily.png").is_file(), "docs/og-daily.png missing")


if __name__ == "__main__":
    unittest.main()
