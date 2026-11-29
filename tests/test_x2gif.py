import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from PIL import Image

import runtime_paths
import x2gif


class X2GifTest(unittest.TestCase):
    def test_is_x_url_recognizes_x_and_twitter_domains(self):
        self.assertTrue(x2gif.is_x_url("https://x.com/alice/status/1234567890"))
        self.assertTrue(x2gif.is_x_url("https://twitter.com/alice/status/1234567890?s=20"))
        self.assertTrue(x2gif.is_x_url("https://mobile.x.com/i/web/status/1234567890"))
        self.assertTrue(x2gif.is_x_url("x.com/alice/status/1234567890"))
        self.assertTrue(x2gif.is_x_url("https://fxtwitter.com/alice/status/1234567890"))
        self.assertTrue(x2gif.is_x_url("https://t.co/abc123"))

        self.assertFalse(x2gif.is_x_url("https://t.me/addstickers/GreenBun"))
        self.assertFalse(x2gif.is_x_url("https://store.line.me/stickershop/product/12345/en"))
        self.assertFalse(x2gif.is_x_url("https://example.com/status/12345"))
        self.assertFalse(x2gif.is_x_url(""))

    def test_parse_tweet_url_extracts_username_and_id(self):
        self.assertEqual(
            x2gif.parse_tweet_url("https://x.com/alice_123/status/1899999999999999999?s=20"),
            ("alice_123", "1899999999999999999"),
        )
        self.assertEqual(
            x2gif.parse_tweet_url("https://twitter.com/i/web/status/1899999999999999999"),
            (None, "1899999999999999999"),
        )
        self.assertEqual(
            x2gif.parse_tweet_url("https://x.com/i/status/1899999999999999999/video/1"),
            (None, "1899999999999999999"),
        )

    def test_parse_tweet_url_rejects_invalid_links(self):
        with self.assertRaises(ValueError):
            x2gif.parse_tweet_url("https://x.com/alice")
        with self.assertRaises(ValueError):
            x2gif.parse_tweet_url("https://t.me/addstickers/GreenBun")

    def test_parse_syndication_filters_only_animated_gif(self):
        payload = {
            "id_str": "12345",
            "user": {"screen_name": "cat_lover"},
            "mediaDetails": [
                {
                    "type": "animated_gif",
                    "original_info": {"width": 480, "height": 270},
                    "video_info": {
                        "variants": [
                            {"bitrate": 0, "content_type": "video/mp4", "url": "https://video.twimg.com/tweet_video/a.mp4"}
                        ]
                    },
                },
                {
                    "type": "video",
                    "video_info": {
                        "variants": [
                            {"bitrate": 832000, "content_type": "video/mp4", "url": "https://video.twimg.com/ext_tw_video/v.mp4"}
                        ]
                    },
                },
                {
                    "type": "photo",
                    "media_url_https": "https://pbs.twimg.com/media/p.jpg",
                },
            ],
        }
        parsed = x2gif._parse_syndication_payload(payload, "12345")
        self.assertEqual(parsed["author"], "cat_lover")
        self.assertEqual(len(parsed["gifs"]), 1)
        self.assertEqual(parsed["gifs"][0]["url"], "https://video.twimg.com/tweet_video/a.mp4")
        self.assertEqual(parsed["skipped_videos"], 1)
        self.assertEqual(parsed["skipped_photos"], 1)

    def test_parse_fxtwitter_filters_only_gif(self):
        payload = {
            "code": 200,
            "tweet": {
                "id": "99999",
                "author": {"screen_name": "meme_bot"},
                "media": {
                    "all": [
                        {"type": "gif", "url": "https://video.twimg.com/tweet_video/g1.mp4", "width": 500, "height": 500},
                        {"type": "video", "url": "https://video.twimg.com/ext_tw_video/v1.mp4"},
                        {"type": "photo", "url": "https://pbs.twimg.com/media/p1.jpg"},
                    ]
                },
            },
        }
        parsed = x2gif._parse_fxtwitter_payload(payload, "99999")
        self.assertEqual(parsed["author"], "meme_bot")
        self.assertEqual([g["url"] for g in parsed["gifs"]], ["https://video.twimg.com/tweet_video/g1.mp4"])
        self.assertEqual(parsed["skipped_videos"], 1)
        self.assertEqual(parsed["skipped_photos"], 1)

    def test_parse_vxtwitter_filters_only_gif(self):
        payload = {
            "tweetID": "88888",
            "user_screen_name": "doge",
            "media_extended": [
                {"type": "gif", "url": "https://video.twimg.com/tweet_video/d.mp4", "size": {"width": 320, "height": 240}},
                {"type": "image", "url": "https://pbs.twimg.com/media/img.jpg"},
            ],
        }
        parsed = x2gif._parse_vxtwitter_payload(payload, "88888")
        self.assertEqual(parsed["author"], "doge")
        self.assertEqual([g["url"] for g in parsed["gifs"]], ["https://video.twimg.com/tweet_video/d.mp4"])
        self.assertEqual(parsed["skipped_photos"], 1)

    def test_fetch_tweet_media_falls_back_on_error(self):
        expected = {
            "tweet_id": "123",
            "author": "alice",
            "gifs": [{"url": "https://video.twimg.com/tweet_video/x.mp4"}],
            "skipped_videos": 0,
            "skipped_photos": 0,
            "quoted_has_gif": False,
            "source": "fxtwitter",
        }
        with mock.patch.object(x2gif, "fetch_from_syndication", side_effect=RuntimeError("403")):
            with mock.patch.object(x2gif, "fetch_from_fxtwitter", return_value=expected) as fx:
                result = x2gif.fetch_tweet_media("123", username="alice", proxies={})
                self.assertEqual(result, expected)
                fx.assert_called_once()

    def test_mp4_to_gif_preserves_resolution_and_animation(self):
        with tempfile.TemporaryDirectory() as tmp:
            mp4 = Path(tmp) / "sample.mp4"
            gif = Path(tmp) / "out.gif"

            # Generate a short 160x120 12fps synthetic MP4 using the bundled ffmpeg
            proc = subprocess.run(
                [
                    runtime_paths.ffmpeg_cmd(),
                    "-y",
                    "-f",
                    "lavfi",
                    "-i",
                    "testsrc=duration=0.5:size=160x120:rate=12",
                    "-pix_fmt",
                    "yuv420p",
                    str(mp4),
                ],
                capture_output=True,
                text=True,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)

            x2gif.mp4_to_gif(mp4, gif)
            self.assertTrue(gif.exists())

            with Image.open(gif) as img:
                self.assertEqual(img.format, "GIF")
                self.assertEqual(img.size, (160, 120))
                self.assertTrue(getattr(img, "is_animated", False))
                self.assertGreaterEqual(getattr(img, "n_frames", 1), 5)

    def test_run_skips_when_only_video_without_creating_dir(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_root = Path(tmp) / "output"
            fake_info = {
                "tweet_id": "555",
                "author": "bob",
                "gifs": [],
                "skipped_videos": 1,
                "skipped_photos": 0,
                "quoted_has_gif": True,
                "source": "syndication",
            }
            with mock.patch.object(x2gif, "ensure_output_root", return_value=out_root):
                with mock.patch.object(x2gif, "fetch_tweet_media", return_value=fake_info):
                    x2gif.run("https://x.com/bob/status/555")
            self.assertFalse((out_root / "x_bob_555").exists())


if __name__ == "__main__":
    unittest.main()
