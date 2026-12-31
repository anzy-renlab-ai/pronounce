#!/usr/bin/env python3
"""Integration tests for the IndexNow submission script."""

from __future__ import annotations

import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


SCRIPT = Path(__file__).with_name("indexnow-submit.sh")


class IndexNowSubmitTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.repo = Path(self.temp_dir.name)
        self.tools = self.repo / "tools"
        self.docs = self.repo / "docs"
        self.tools.mkdir()
        self.docs.mkdir()
        shutil.copy2(SCRIPT, self.tools / SCRIPT.name)
        (self.docs / ".indexnow-key").write_text(
            "test-indexnow-key\n", encoding="utf-8"
        )

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def write_sitemap(self, name: str, *urls: str, lastmod: str = "") -> None:
        lm = f"<lastmod>{lastmod}</lastmod>" if lastmod else ""
        rows = "\n".join(f"  <url><loc>{url}</loc>{lm}</url>" for url in urls)
        (self.docs / name).write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f"{rows}\n"
            "</urlset>\n",
            encoding="utf-8",
        )

    def init_git_repo(self) -> None:
        subprocess.run(["git", "init", "-q"], cwd=self.repo, check=True)
        subprocess.run(["git", "config", "user.email", "test@example.test"], cwd=self.repo, check=True)
        subprocess.run(["git", "config", "user.name", "Test"], cwd=self.repo, check=True)

    def git_commit(self, msg: str) -> str:
        subprocess.run(["git", "add", "-A"], cwd=self.repo, check=True)
        subprocess.run(["git", "commit", "-q", "-m", msg], cwd=self.repo, check=True)
        return subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=self.repo, text=True).strip()

    def run_script(self, *args: str, extra_env: dict[str, str] | None = None) -> subprocess.CompletedProcess[str]:
        env = os.environ.copy()
        env.update(
            {
                "INDEXNOW_DRY_RUN": "1",
                "SITE_URL": "https://example.test",
            }
        )
        if extra_env:
            env.update(extra_env)
        return subprocess.run(
            ["bash", str(self.tools / SCRIPT.name), *args],
            cwd=self.repo,
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )

    def test_dry_run_submits_every_required_page_sitemap(self) -> None:
        urls = (
            "https://example.test/english",
            "https://example.test/editorial",
            "https://example.test/chinese",
        )
        for sitemap, url in zip(
            ("sitemap.xml", "sitemap-seo.xml", "sitemap-zh.xml"), urls
        ):
            self.write_sitemap(sitemap, url)

        result = self.run_script()

        self.assertEqual(result.returncode, 0, result.stderr)
        for url in urls:
            self.assertIn(url, result.stdout)

    def test_missing_required_sitemap_fails_before_submission(self) -> None:
        self.write_sitemap("sitemap.xml", "https://example.test/english")
        self.write_sitemap("sitemap-seo.xml", "https://example.test/editorial")

        result = self.run_script()

        self.assertEqual(result.returncode, 2, result.stdout)
        self.assertIn("sitemap-zh.xml", result.stderr)

    def test_large_dry_run_truncates_payload_without_sigpipe_failure(self) -> None:
        bulk_urls = [
            f"https://example.test/bulk/{index:05d}-{'x' * 160}"
            for index in range(5_000)
        ]
        self.write_sitemap("sitemap.xml", *bulk_urls)
        self.write_sitemap("sitemap-seo.xml", "https://example.test/editorial")
        self.write_sitemap("sitemap-zh.xml", "https://example.test/chinese")

        result = self.run_script()

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Submitting 5002 URLs to IndexNow", result.stdout)
        self.assertIn("Dry run — payload:", result.stdout)
        self.assertIn(bulk_urls[0], result.stdout)
        self.assertTrue(result.stdout.endswith("...\n"), result.stdout[-100:])

    def test_dry_run_deduplicates_urls_across_page_sitemaps(self) -> None:
        duplicate = "https://example.test/shared"
        self.write_sitemap("sitemap.xml", duplicate)
        self.write_sitemap("sitemap-seo.xml", duplicate)
        self.write_sitemap("sitemap-zh.xml", duplicate)

        result = self.run_script()

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.count(duplicate), 1, result.stdout)

    def test_only_new_uses_state_file_and_skips_already_submitted_urls(self) -> None:
        self.write_sitemap("sitemap.xml", "https://example.test/word/old", "https://example.test/word/new")
        self.write_sitemap("sitemap-seo.xml", "https://example.test/editorial")
        self.write_sitemap("sitemap-zh.xml", "https://example.test/zh/word/old")
        state_dir = self.repo / ".indexnow"
        state_dir.mkdir()
        (state_dir / "last-submitted.txt").write_text(
            "https://example.test/editorial\n"
            "https://example.test/word/old\n"
            "https://example.test/zh/word/old\n",
            encoding="utf-8",
        )

        result = self.run_script("--only-new")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Submitting 1 URLs to IndexNow", result.stdout)
        self.assertIn("https://example.test/word/new", result.stdout)
        self.assertNotIn("https://example.test/word/old", result.stdout)

    def test_only_new_without_state_or_git_history_refuses_full_broadcast(self) -> None:
        self.write_sitemap("sitemap.xml", "https://example.test/word/a", "https://example.test/word/b")
        self.write_sitemap("sitemap-seo.xml", "https://example.test/editorial")
        self.write_sitemap("sitemap-zh.xml", "https://example.test/zh/word/a")

        result = self.run_script("--only-new")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("Submitting", result.stdout)
        self.assertIn("Refusing full-site broadcast", result.stderr)

    def test_only_new_without_state_falls_back_to_git_diff_and_ignores_lastmod_churn(self) -> None:
        self.init_git_repo()
        self.write_sitemap("sitemap.xml", "https://example.test/word/old", lastmod="2026-12-01")
        self.write_sitemap("sitemap-seo.xml", "https://example.test/editorial", lastmod="2026-12-01")
        self.write_sitemap("sitemap-zh.xml", "https://example.test/zh/word/old", lastmod="2026-12-01")
        self.git_commit("initial")

        # Update lastmod on old URLs AND add 1 genuinely new word
        self.write_sitemap("sitemap.xml", "https://example.test/word/old", "https://example.test/word/kettu", lastmod="2026-12-31")
        self.write_sitemap("sitemap-seo.xml", "https://example.test/editorial", lastmod="2026-12-31")
        self.write_sitemap("sitemap-zh.xml", "https://example.test/zh/word/old", "https://example.test/zh/word/kettu", lastmod="2026-12-31")
        self.git_commit("add kettu")

        result = self.run_script("--only-new")

        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Submitting 2 URLs to IndexNow", result.stdout)
        self.assertIn("https://example.test/word/kettu", result.stdout)
        self.assertIn("https://example.test/zh/word/kettu", result.stdout)
        self.assertNotIn("https://example.test/word/old", result.stdout)

    def test_git_diff_explicit_range_and_safety_cap(self) -> None:
        self.init_git_repo()
        self.write_sitemap("sitemap.xml", "https://example.test/word/old")
        self.write_sitemap("sitemap-seo.xml", "https://example.test/editorial")
        self.write_sitemap("sitemap-zh.xml", "https://example.test/zh/word/old")
        c1 = self.git_commit("base")

        new_urls = [f"https://example.test/word/w{i}" for i in range(5)]
        self.write_sitemap("sitemap.xml", "https://example.test/word/old", *new_urls)
        c2 = self.git_commit("add 5 words")

        # Within cap -> submits 5
        ok_res = self.run_script("--git-diff", f"{c1}..{c2}", extra_env={"INDEXNOW_MAX_URLS": "10"})
        self.assertEqual(ok_res.returncode, 0, ok_res.stderr)
        self.assertIn("Submitting 5 URLs to IndexNow", ok_res.stdout)

        # Above cap -> refuses bulk broadcast safely
        cap_res = self.run_script("--git-diff", f"{c1}..{c2}", extra_env={"INDEXNOW_MAX_URLS": "3"})
        self.assertEqual(cap_res.returncode, 0, cap_res.stderr)
        self.assertNotIn("Submitting", cap_res.stdout)
        self.assertIn("Safety cap", cap_res.stderr)


if __name__ == "__main__":
    unittest.main()
