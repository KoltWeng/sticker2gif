import io
import tempfile
import zipfile
from pathlib import Path
from unittest import mock

import unittest

import line2gif
import sticker2gif


def _make_pack_zip(names, anim_dir="animation@2x"):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as z:
        z.writestr("productInfo.meta", "{}")
        for name in names:
            z.writestr(f"{anim_dir}/{name}", "fake-png-bytes")
    return buffer.getvalue()


class LineCleanupTest(unittest.TestCase):
    def test_static_pack_leaves_no_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            meta = {"title": {"en": "Static"}, "hasAnimation": False}
            with mock.patch.object(line2gif, "get_metadata", return_value=meta):
                line2gif.run("https://store.line.me/stickershop/product/111/zh", root)
            self.assertFalse((root / "line_111").exists())
            self.assertFalse(root.exists())

    def test_missing_animation_folder_leaves_no_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            meta = {"title": {"en": "Pack"}, "hasAnimation": True}
            payload = _make_pack_zip(["01.png"], anim_dir="static")

            def fake_download(pack_id, zip_type, save_dir):
                path = Path(save_dir) / "pack.zip"
                path.write_bytes(payload)
                return str(path)

            with mock.patch.object(line2gif, "get_metadata", return_value=meta), \
                 mock.patch.object(line2gif, "download_zip", side_effect=fake_download):
                line2gif.run("https://store.line.me/stickershop/product/222/zh", root)
            self.assertFalse((root / "line_222").exists())

    def test_all_conversions_failing_prunes_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            meta = {"title": {"en": "Pack"}, "hasAnimation": True}
            payload = _make_pack_zip(["01.png", "02.png"])

            def fake_download(pack_id, zip_type, save_dir):
                path = Path(save_dir) / "pack.zip"
                path.write_bytes(payload)
                return str(path)

            with mock.patch.object(line2gif, "get_metadata", return_value=meta), \
                 mock.patch.object(line2gif, "download_zip", side_effect=fake_download), \
                 mock.patch.object(line2gif, "apng_to_gif", side_effect=RuntimeError("boom")):
                line2gif.run("https://store.line.me/stickershop/product/333/zh", root)
            self.assertFalse((root / "line_333").exists())

    def test_partial_success_keeps_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            meta = {"title": {"en": "Pack"}, "hasAnimation": True}
            payload = _make_pack_zip(["01.png", "02.png"])

            def fake_download(pack_id, zip_type, save_dir):
                path = Path(save_dir) / "pack.zip"
                path.write_bytes(payload)
                return str(path)

            calls = []

            def fake_convert(apng_path, gif_path):
                calls.append(gif_path)
                if len(calls) == 1:
                    raise RuntimeError("boom")
                Path(gif_path).write_bytes(b"GIF89a")

            with mock.patch.object(line2gif, "get_metadata", return_value=meta), \
                 mock.patch.object(line2gif, "download_zip", side_effect=fake_download), \
                 mock.patch.object(line2gif, "apng_to_gif", side_effect=fake_convert):
                line2gif.run("https://store.line.me/stickershop/product/444/zh", root)

            out_dir = root / "line_444"
            self.assertTrue(out_dir.is_dir())
            self.assertEqual([p.name for p in sorted(out_dir.iterdir())], ["002.gif"])

    def test_no_intermediate_files_left_in_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            meta = {"title": {"en": "Pack"}, "hasAnimation": True}
            payload = _make_pack_zip(["01.png"])

            def fake_download(pack_id, zip_type, save_dir):
                path = Path(save_dir) / "pack.zip"
                path.write_bytes(payload)
                return str(path)

            def fake_convert(apng_path, gif_path):
                Path(gif_path).write_bytes(b"GIF89a")

            with mock.patch.object(line2gif, "get_metadata", return_value=meta), \
                 mock.patch.object(line2gif, "download_zip", side_effect=fake_download), \
                 mock.patch.object(line2gif, "apng_to_gif", side_effect=fake_convert):
                line2gif.run("https://store.line.me/stickershop/product/555/zh", root)

            out_dir = root / "line_555"
            self.assertEqual([p.name for p in sorted(out_dir.iterdir())], ["001.gif"])


class TokenRedactionTest(unittest.TestCase):
    TOKEN = "123456789:AAFakeTokenForTestingOnly_xyz123"

    def test_redacts_token_from_environment(self):
        with mock.patch.dict(sticker2gif.os.environ, {"TELEGRAM_BOT_TOKEN": self.TOKEN}):
            out = sticker2gif.redact(f"https://api.telegram.org/bot{self.TOKEN}/getFile")
            self.assertNotIn(self.TOKEN, out)
            self.assertIn("***", out)

    def test_redacts_token_shaped_strings_not_in_environment(self):
        with mock.patch.dict(sticker2gif.os.environ, {}, clear=True):
            other = "987654321:BBsomeOtherTokenShapedValue00"
            out = sticker2gif.redact(f"bot{other}/x")
            self.assertNotIn(other, out)

    def test_leaves_ordinary_text_untouched(self):
        with mock.patch.dict(sticker2gif.os.environ, {}, clear=True):
            text = "HTTPSConnectionPool(host='api.telegram.org', port=443)"
            self.assertEqual(sticker2gif.redact(text), text)

    def test_download_failure_message_has_no_token(self):
        with mock.patch.dict(sticker2gif.os.environ, {"TELEGRAM_BOT_TOKEN": self.TOKEN}), \
             mock.patch.object(sticker2gif.time, "sleep"), \
             mock.patch.object(sticker2gif.requests, "get",
                               side_effect=Exception(f"failed url /bot{self.TOKEN}/getFile")):
            with self.assertRaises(RuntimeError) as ctx:
                sticker2gif.download_file("fid", "/tmp")
            self.assertNotIn(self.TOKEN, str(ctx.exception))

    def test_api_description_is_redacted(self):
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch.dict(sticker2gif.os.environ, {"TELEGRAM_BOT_TOKEN": self.TOKEN}), \
                 mock.patch.object(sticker2gif.requests, "get") as get:
                get.return_value.json.return_value = {
                    "ok": False,
                    "description": f"Unauthorized for bot{self.TOKEN}",
                }
                with mock.patch("builtins.print") as printed:
                    with self.assertRaises(SystemExit):
                        sticker2gif.run("https://t.me/addstickers/Pack", Path(tmp))
                printed_text = " ".join(str(c) for c in printed.call_args_list)
                self.assertNotIn(self.TOKEN, printed_text)


class TelegramCleanupTest(unittest.TestCase):
    def _patch_api(self, stickers):
        response = {"ok": True, "result": {"stickers": stickers}}
        get = mock.Mock()
        get.return_value.json.return_value = response
        return mock.patch.object(sticker2gif.requests, "get", get), \
            mock.patch.object(sticker2gif, "api_base", return_value="http://x")

    def test_missing_token_creates_nothing(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            with mock.patch.dict(sticker2gif.os.environ, {}, clear=True):
                with self.assertRaises(RuntimeError):
                    sticker2gif.run("https://t.me/addstickers/Pack", root)
            self.assertFalse(root.exists())

    def test_all_conversions_failing_prunes_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            api, base = self._patch_api([{"file_id": "a", "is_animated": True}])
            with api, base, \
                 mock.patch.object(sticker2gif, "download_file", side_effect=RuntimeError("net down")):
                sticker2gif.run("https://t.me/addstickers/BadPack", root)
            self.assertFalse((root / "BadPack").exists())

    def test_raw_file_removed_when_conversion_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            stickers = [
                {"file_id": "a", "is_animated": True},
                {"file_id": "b", "is_animated": False, "is_video": False},
            ]
            api, base = self._patch_api(stickers)

            def fake_download(file_id, save_dir):
                path = Path(save_dir) / f"{file_id}.raw"
                path.write_bytes(b"data")
                return str(path)

            def fake_webp(raw, gif):
                Path(gif).write_bytes(b"GIF89a")

            with api, base, \
                 mock.patch.object(sticker2gif, "download_file", side_effect=fake_download), \
                 mock.patch.object(sticker2gif, "tgs_to_gif", side_effect=RuntimeError("render fail")), \
                 mock.patch.object(sticker2gif, "webp_to_gif", side_effect=fake_webp):
                sticker2gif.run("https://t.me/addstickers/MixedPack", root)

            out_dir = root / "MixedPack"
            self.assertEqual([p.name for p in sorted(out_dir.iterdir())], ["002.gif"])

    def test_empty_pack_creates_nothing(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "out"
            api, base = self._patch_api([])
            with api, base:
                sticker2gif.run("https://t.me/addstickers/EmptyPack", root)
            self.assertFalse((root / "EmptyPack").exists())


if __name__ == "__main__":
    unittest.main()
