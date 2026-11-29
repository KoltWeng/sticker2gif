import tempfile
import unittest
from pathlib import Path
from unittest import mock

import runtime_paths
import sticker2gif


class RuntimePathsTest(unittest.TestCase):
    def test_output_root_uses_source_directory_when_not_frozen(self):
        expected = Path(runtime_paths.__file__).resolve().parent / "output"
        self.assertEqual(runtime_paths.output_root(), expected)

    def test_output_root_uses_home_directory_when_frozen(self):
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch.object(runtime_paths.sys, "frozen", True, create=True):
                with mock.patch.object(runtime_paths.Path, "home", return_value=Path(tmp)):
                    expected = Path(tmp) / "Sticker2GIF" / "output"
                    self.assertEqual(runtime_paths.output_root(), expected)

    def test_open_folder_uses_open_on_macos(self):
        with mock.patch.object(runtime_paths.sys, "platform", "darwin"):
            with mock.patch.object(runtime_paths.subprocess, "Popen") as popen:
                runtime_paths.open_folder("/tmp/example")
                popen.assert_called_once_with(["open", "/tmp/example"])

    def test_open_folder_uses_startfile_on_windows(self):
        with mock.patch.object(runtime_paths.sys, "platform", "win32"):
            with mock.patch.object(runtime_paths.os, "startfile", create=True) as startfile:
                with tempfile.TemporaryDirectory() as tmp:
                    target = Path(tmp) / "example"
                    runtime_paths.open_folder(target)
                    startfile.assert_called_once_with(str(target))

    def test_ffmpeg_cmd_prefers_bundled_binary_when_frozen(self):
        with tempfile.TemporaryDirectory() as tmp:
            ffmpeg = Path(tmp) / "ffmpeg"
            ffmpeg.write_text("")
            ffmpeg.chmod(0o755)

            with mock.patch.object(runtime_paths.sys, "frozen", True, create=True):
                with mock.patch.object(runtime_paths.sys, "_MEIPASS", tmp, create=True):
                    self.assertEqual(runtime_paths.ffmpeg_cmd(), str(ffmpeg))

    def test_ffmpeg_cmd_falls_back_to_path_name(self):
        with mock.patch.object(runtime_paths.sys, "frozen", False, create=True):
            with mock.patch.dict(runtime_paths.sys.modules, {"imageio_ffmpeg": None}):
                self.assertEqual(runtime_paths.ffmpeg_cmd(), "ffmpeg")

    def test_ffmpeg_cmd_uses_imageio_binary_when_available(self):
        fake_module = mock.Mock()
        fake_module.get_ffmpeg_exe.return_value = "/tmp/imageio-ffmpeg"
        with mock.patch.dict(runtime_paths.sys.modules, {"imageio_ffmpeg": fake_module}):
            with mock.patch.object(runtime_paths.sys, "frozen", False, create=True):
                self.assertEqual(runtime_paths.ffmpeg_cmd(), "/tmp/imageio-ffmpeg")

    def test_ffmpeg_cmd_finds_platform_named_binary_inside_bundle(self):
        with tempfile.TemporaryDirectory() as tmp:
            bundled = Path(tmp) / "ffmpeg-macos-arm64-v6.0"
            bundled.write_text("")
            bundled.chmod(0o755)
            with mock.patch.object(runtime_paths.sys, "frozen", True, create=True):
                with mock.patch.object(runtime_paths.sys, "_MEIPASS", tmp, create=True):
                    self.assertEqual(runtime_paths.ffmpeg_cmd(), str(bundled))

    def test_playwright_browsers_path_uses_bundle_directory_when_frozen(self):
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch.object(runtime_paths.sys, "frozen", True, create=True):
                with mock.patch.object(runtime_paths.sys, "_MEIPASS", tmp, create=True):
                    self.assertEqual(
                        runtime_paths.playwright_browsers_path(),
                        Path(tmp) / "ms-playwright",
                    )

    def test_lottie_script_path_uses_bundle_file_when_frozen(self):
        with tempfile.TemporaryDirectory() as tmp:
            lottie = Path(tmp) / "lottie.min.js"
            lottie.write_text("window.lottie = {};", encoding="utf-8")
            with mock.patch.object(runtime_paths.sys, "frozen", True, create=True):
                with mock.patch.object(runtime_paths.sys, "_MEIPASS", tmp, create=True):
                    self.assertEqual(runtime_paths.lottie_script_path(), lottie)

    def test_chromium_executable_path_finds_headless_shell(self):
        with tempfile.TemporaryDirectory() as tmp:
            shell = Path(tmp) / "ms-playwright" / "chromium_headless_shell-1223" / "chrome-headless-shell-mac-arm64" / "chrome-headless-shell"
            shell.parent.mkdir(parents=True)
            shell.write_text("")
            shell.chmod(0o755)
            with mock.patch.object(runtime_paths.sys, "frozen", True, create=True):
                with mock.patch.object(runtime_paths.sys, "_MEIPASS", tmp, create=True):
                    self.assertEqual(runtime_paths.chromium_executable_path(), shell)

    def test_get_bot_token_reads_environment(self):
        with mock.patch.dict(sticker2gif.os.environ, {"TELEGRAM_BOT_TOKEN": "123:abc"}, clear=False):
            self.assertEqual(sticker2gif.get_bot_token(), "123:abc")

    def test_get_bot_token_rejects_missing_token(self):
        with mock.patch.dict(sticker2gif.os.environ, {}, clear=True):
            with self.assertRaisesRegex(RuntimeError, "TELEGRAM_BOT_TOKEN"):
                sticker2gif.get_bot_token()

    def test_save_and_load_config_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch.object(runtime_paths, "app_root", return_value=Path(tmp)):
                runtime_paths.save_config("7890", "bot-token-123")
                loaded = runtime_paths.load_config()
                self.assertEqual(
                    loaded,
                    {"proxy_port": "7890", "telegram_bot_token": "bot-token-123"},
                )

    def test_load_config_defaults_when_missing(self):
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch.object(runtime_paths, "app_root", return_value=Path(tmp)):
                loaded = runtime_paths.load_config()
                self.assertEqual(
                    loaded,
                    {"proxy_port": runtime_paths.DEFAULT_PROXY_PORT, "telegram_bot_token": ""},
                )


if __name__ == "__main__":
    unittest.main()
