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

    def test_selected_output_root_uses_saved_preference(self):
        with tempfile.TemporaryDirectory() as tmp:
            selected = Path(tmp) / "chosen-output"
            settings = Path(tmp) / "settings.json"
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                self.assertEqual(runtime_paths.save_output_root(selected), selected)
                self.assertTrue(selected.is_dir())
                self.assertEqual(runtime_paths.selected_output_root(), selected)

    def test_selected_output_root_falls_back_for_invalid_settings(self):
        with tempfile.TemporaryDirectory() as tmp:
            settings = Path(tmp) / "settings.json"
            settings.write_text("not valid json", encoding="utf-8")
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                self.assertEqual(runtime_paths.selected_output_root(), runtime_paths.output_root())

    def test_proxy_port_round_trip(self):
        with tempfile.TemporaryDirectory() as tmp:
            settings = Path(tmp) / "settings.json"
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                self.assertEqual(runtime_paths.saved_proxy_port(), "")
                runtime_paths.save_proxy_port(" 1082 ")
                self.assertEqual(runtime_paths.saved_proxy_port(), "1082")
                runtime_paths.save_proxy_port("")
                self.assertEqual(runtime_paths.saved_proxy_port(), "")

    def test_non_numeric_proxy_port_is_not_saved(self):
        with tempfile.TemporaryDirectory() as tmp:
            settings = Path(tmp) / "settings.json"
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                runtime_paths.save_proxy_port("abc")
                self.assertEqual(runtime_paths.saved_proxy_port(), "")
                self.assertNotIn("proxy_port", runtime_paths.load_settings())

    def test_proxy_is_reachable_detects_listening_socket(self):
        import socket

        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv:
            srv.bind(("127.0.0.1", 0))
            srv.listen(1)
            port = srv.getsockname()[1]
            self.assertTrue(runtime_paths.proxy_is_reachable(port))

    def test_proxy_is_reachable_rejects_invalid_input(self):
        self.assertFalse(runtime_paths.proxy_is_reachable("abc"))
        self.assertFalse(runtime_paths.proxy_is_reachable(""))
        self.assertFalse(runtime_paths.proxy_is_reachable(None))

    def test_bot_token_round_trip(self):
        with tempfile.TemporaryDirectory() as tmp:
            settings = Path(tmp) / "settings.json"
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                self.assertEqual(runtime_paths.saved_bot_token(), "")
                runtime_paths.save_bot_token("  123:abc  ")
                self.assertEqual(runtime_paths.saved_bot_token(), "123:abc")

    def test_saving_empty_token_removes_it(self):
        with tempfile.TemporaryDirectory() as tmp:
            settings = Path(tmp) / "settings.json"
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                runtime_paths.save_bot_token("123:abc")
                runtime_paths.save_bot_token("")
                self.assertEqual(runtime_paths.saved_bot_token(), "")
                self.assertNotIn("bot_token", runtime_paths.load_settings())

    def test_token_and_output_root_do_not_overwrite_each_other(self):
        with tempfile.TemporaryDirectory() as tmp:
            settings = Path(tmp) / "settings.json"
            chosen = Path(tmp) / "gifs"
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                runtime_paths.save_bot_token("123:abc")
                runtime_paths.save_output_root(chosen)
                self.assertEqual(runtime_paths.saved_bot_token(), "123:abc")
                self.assertEqual(runtime_paths.selected_output_root(), chosen)

                runtime_paths.save_bot_token("456:def")
                self.assertEqual(runtime_paths.selected_output_root(), chosen)

    def test_settings_file_is_owner_only_readable(self):
        with tempfile.TemporaryDirectory() as tmp:
            settings = Path(tmp) / "settings.json"
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                runtime_paths.save_bot_token("123:abc")
                self.assertEqual(settings.stat().st_mode & 0o777, 0o600)

    def test_load_settings_ignores_non_dict_payload(self):
        with tempfile.TemporaryDirectory() as tmp:
            settings = Path(tmp) / "settings.json"
            settings.write_text('["unexpected"]', encoding="utf-8")
            with mock.patch.object(runtime_paths, "settings_path", return_value=settings):
                self.assertEqual(runtime_paths.load_settings(), {})
                self.assertEqual(runtime_paths.saved_bot_token(), "")

    def test_prune_empty_dir_removes_only_empty_directories(self):
        with tempfile.TemporaryDirectory() as tmp:
            empty = Path(tmp) / "empty"
            empty.mkdir()
            self.assertTrue(runtime_paths.prune_empty_dir(empty))
            self.assertFalse(empty.exists())

            filled = Path(tmp) / "filled"
            filled.mkdir()
            (filled / "001.gif").write_text("", encoding="utf-8")
            self.assertFalse(runtime_paths.prune_empty_dir(filled))
            self.assertTrue(filled.is_dir())

            self.assertFalse(runtime_paths.prune_empty_dir(Path(tmp) / "missing"))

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
