import customtkinter as ctk
import tkinter as tk
from tkinter import scrolledtext
import threading
import sys
import os

import sticker2gif
import line2gif
import x2gif
from runtime_paths import ensure_output_root, load_config, open_folder, save_config

PRIMARY      = "#5E9E64"
PRIMARY_DARK = "#4d8a53"
SUCCESS      = "#4CAF50"
CARD         = "#FFFFFF"
BORDER       = "#E5E7EB"
BG           = "#F7F8FA"
TEXT         = "#1F2937"
TEXT_MUTED   = "#6B7280"


class App(ctk.CTk):
    def __init__(self):
        super().__init__()
        ctk.set_appearance_mode("light")
        ctk.set_default_color_theme("green")

        self.title("翁叔表情包转 GIF")
        self.geometry("720x680")
        self.resizable(False, False)
        self.configure(fg_color=BG)
        self._config = load_config()
        self._had_gui_token = bool(self._config.get("telegram_bot_token"))

        self._build_header()
        self._build_input()
        self._build_button()
        self._build_log()
        self._build_bottom()
        self._build_advanced()
        self._build_footer()

    def _build_header(self):
        hdr = ctk.CTkFrame(self, fg_color=CARD, corner_radius=12,
                           border_width=1, border_color=BORDER)
        hdr.pack(fill="x", padx=20, pady=(16, 0))

        icon_box = ctk.CTkFrame(hdr, width=64, height=64,
                                fg_color="#F0F7F0", corner_radius=14)
        icon_box.pack(side="left", padx=(20, 14), pady=16)
        icon_box.pack_propagate(False)
        ctk.CTkLabel(icon_box, text="🎭",
            font=ctk.CTkFont(size=30)).place(relx=.5, rely=.5, anchor="center")

        txt = ctk.CTkFrame(hdr, fg_color="transparent")
        txt.pack(side="left", pady=16)
        ctk.CTkLabel(txt, text="翁叔表情包转GIF",
            font=ctk.CTkFont(family="PingFang SC", size=24, weight="bold"),
            text_color=TEXT, anchor="w").pack(anchor="w")
        ctk.CTkLabel(txt, text="支持 Telegram / LINE / X (Twitter)",
            font=ctk.CTkFont(family="PingFang SC", size=14),
            text_color=PRIMARY, anchor="w").pack(anchor="w", pady=(2, 0))
        ctk.CTkLabel(txt, text="一键导出全部 GIF 动图",
            font=ctk.CTkFont(family="PingFang SC", size=12),
            text_color=TEXT_MUTED, anchor="w").pack(anchor="w")

    def _build_input(self):
        box = ctk.CTkFrame(self, fg_color=CARD, corner_radius=12,
                           border_width=1, border_color=BORDER)
        box.pack(fill="x", padx=20, pady=(12, 0))

        ctk.CTkLabel(box, text="表情包 / 帖子链接",
            font=ctk.CTkFont(family="PingFang SC", size=12),
            text_color=TEXT_MUTED).pack(anchor="w", padx=16, pady=(12, 4))

        entry_row = ctk.CTkFrame(box, fg_color="transparent")
        entry_row.pack(fill="x", padx=16, pady=(0, 4))

        ctk.CTkLabel(entry_row, text="🔗", width=24,
            font=ctk.CTkFont(size=14)).pack(side="left")

        self.url_entry = ctk.CTkEntry(entry_row,
            placeholder_text="粘贴 Telegram、LINE 表情包或 X (Twitter) 帖子链接",
            font=ctk.CTkFont(family="PingFang SC", size=13),
            fg_color=BG, border_color=BORDER,
            text_color=TEXT, height=44, corner_radius=10)
        self.url_entry.pack(side="left", fill="x", expand=True, padx=(6, 0))
        self.url_entry.bind("<KeyRelease>", self._detect_platform)
        self.url_entry.bind("<Return>", lambda e: self.start())

        hint_row = ctk.CTkFrame(box, fg_color="transparent")
        hint_row.pack(fill="x", padx=16, pady=(0, 12))
        ctk.CTkLabel(hint_row,
            text="例如：t.me/addstickers/xxx、store.line.me/stickershop/product/xxx 或 x.com/xxx/status/xxx",
            font=ctk.CTkFont(family="PingFang SC", size=11),
            text_color=TEXT_MUTED).pack(side="left")
        self.platform_lbl = ctk.CTkLabel(hint_row, text="",
            font=ctk.CTkFont(family="PingFang SC", size=11, weight="bold"),
            text_color=PRIMARY)
        self.platform_lbl.pack(side="right")

    def _build_button(self):
        self.start_btn = ctk.CTkButton(self,
            text="⚡  开始转换",
            font=ctk.CTkFont(family="PingFang SC", size=16, weight="bold"),
            fg_color=PRIMARY, hover_color=PRIMARY_DARK,
            text_color=CARD, height=52, corner_radius=12,
            command=self.start)
        self.start_btn.pack(fill="x", padx=20, pady=12)

    def _build_log(self):
        box = ctk.CTkFrame(self, fg_color=CARD, corner_radius=12,
                           border_width=1, border_color=BORDER)
        box.pack(fill="both", expand=True, padx=20)

        ctk.CTkLabel(box, text="转换日志",
            font=ctk.CTkFont(family="PingFang SC", size=12),
            text_color=TEXT_MUTED).pack(anchor="w", padx=16, pady=(12, 4))

        self.log = scrolledtext.ScrolledText(box,
            font=("Menlo", 11),
            bg=CARD, fg=TEXT,
            relief="flat", bd=0,
            state="disabled",
            wrap="word")
        self.log.pack(fill="both", expand=True, padx=12, pady=(0, 12))
        self.log.tag_config("success", foreground=SUCCESS)
        self.log.tag_config("error",   foreground="#EF4444")
        self.log.tag_config("info",    foreground=PRIMARY)

    def _build_bottom(self):
        self.open_btn = ctk.CTkButton(self,
            text="🗂   打开输出文件夹",
            font=ctk.CTkFont(family="PingFang SC", size=14),
            fg_color=CARD, hover_color="#F0F7F0",
            text_color=TEXT, border_width=1, border_color=BORDER,
            height=46, corner_radius=12,
            command=self.open_output)
        self.open_btn.pack(fill="x", padx=20, pady=12)

    def _build_advanced(self):
        self.adv_open = tk.BooleanVar(value=False)

        toggle_frame = ctk.CTkFrame(self, fg_color=CARD, corner_radius=12,
                                    border_width=1, border_color=BORDER)
        toggle_frame.pack(fill="x", padx=20)

        toggle_btn = ctk.CTkButton(toggle_frame,
            text="⚙️  高级设置",
            font=ctk.CTkFont(family="PingFang SC", size=13),
            fg_color="transparent", hover_color="#F5F5F5",
            text_color=TEXT_MUTED, anchor="w",
            command=self._toggle_advanced)
        toggle_btn.pack(side="left", fill="x", expand=True, padx=4, pady=4)

        self.adv_arrow = ctk.CTkLabel(toggle_frame, text="∨",
            font=ctk.CTkFont(size=13), text_color=TEXT_MUTED)
        self.adv_arrow.pack(side="right", padx=16)

        self.adv_frame = ctk.CTkFrame(self, fg_color=CARD,
                                      corner_radius=0, border_width=0)

        port_row = ctk.CTkFrame(self.adv_frame, fg_color="transparent")
        port_row.pack(fill="x", padx=20, pady=(8, 8))

        ctk.CTkLabel(port_row, text="代理端口",
            font=ctk.CTkFont(family="PingFang SC", size=12),
            text_color=TEXT_MUTED, width=70, anchor="w").pack(side="left")

        self.port_entry = ctk.CTkEntry(port_row,
            font=ctk.CTkFont(family="Menlo", size=12),
            width=90, height=34, corner_radius=8,
            fg_color=BG, border_color=BORDER, text_color=TEXT)
        if self._config.get("proxy_port"):
            self.port_entry.insert(0, self._config["proxy_port"])
        self.port_entry.pack(side="left", padx=(8, 12))

        ctk.CTkLabel(port_row,
            text="Telegram 和 X 可能需要代理端口；留空则直连",
            font=ctk.CTkFont(family="PingFang SC", size=11),
            text_color=TEXT_MUTED).pack(side="left")

        token_row = ctk.CTkFrame(self.adv_frame, fg_color="transparent")
        token_row.pack(fill="x", padx=20, pady=(0, 12))

        ctk.CTkLabel(token_row, text="TG Token",
            font=ctk.CTkFont(family="PingFang SC", size=12),
            text_color=TEXT_MUTED, width=70, anchor="w").pack(side="left")

        self.token_entry = ctk.CTkEntry(token_row,
            placeholder_text="仅 Telegram 需要（X 和 LINE 无需填写）",
            font=ctk.CTkFont(family="Menlo", size=12),
            height=34, corner_radius=8,
            fg_color=BG, border_color=BORDER, text_color=TEXT,
            show="*")
        if self._config.get("telegram_bot_token"):
            self.token_entry.insert(0, self._config["telegram_bot_token"])
        self.token_entry.pack(side="left", fill="x", expand=True, padx=(8, 0))

    def _toggle_advanced(self):
        if self.adv_open.get():
            self.adv_frame.pack_forget()
            self.adv_arrow.configure(text="∨")
            self.adv_open.set(False)
        else:
            self.adv_frame.pack(fill="x", after=self.open_btn)
            self.adv_arrow.configure(text="∧")
            self.adv_open.set(True)

    def _build_footer(self):
        footer = ctk.CTkFrame(self, fg_color="transparent")
        footer.pack(fill="x", pady=(8, 8))
        ctk.CTkLabel(footer,
            text="v1.1.0  |  翁叔出品  |  仅供学习交流",
            font=ctk.CTkFont(family="PingFang SC", size=11),
            text_color=TEXT_MUTED).pack()

    def _detect_platform(self, event=None):
        url = self.url_entry.get().strip()
        if "t.me" in url or "telegram" in url.lower():
            self.platform_lbl.configure(text="📱 Telegram", text_color=PRIMARY)
        elif "line.me" in url or "store.line" in url.lower():
            self.platform_lbl.configure(text="💬 LINE", text_color=PRIMARY)
        elif x2gif.is_x_url(url):
            self.platform_lbl.configure(text="𝕏 X (Twitter)", text_color=PRIMARY)
        elif url:
            self.platform_lbl.configure(text="❓ 未知平台", text_color=TEXT_MUTED)
        else:
            self.platform_lbl.configure(text="")

    def open_output(self):
        open_folder(ensure_output_root())

    def _log_write(self, text):
        def _write():
            self.log.configure(state="normal")
            if "✓" in text or "完成" in text:
                self.log.insert(tk.END, text, "success")
            elif "失败" in text or "❌" in text:
                self.log.insert(tk.END, text, "error")
            elif "📦" in text or "🎭" in text or "💡" in text:
                self.log.insert(tk.END, text, "info")
            else:
                self.log.insert(tk.END, text)
            self.log.see(tk.END)
            self.log.configure(state="disabled")
        self.after(0, _write)

    def start(self):
        url = self.url_entry.get().strip()
        if not url:
            return

        port = self.port_entry.get().strip()
        token = self.token_entry.get().strip()
        try:
            save_config(port, token)
        except Exception:
            pass

        if port.isdigit():
            os.environ["http_proxy"]  = f"http://127.0.0.1:{port}"
            os.environ["https_proxy"] = f"http://127.0.0.1:{port}"
            os.environ["PROXY_PORT"] = port
        else:
            os.environ.pop("PROXY_PORT", None)
            os.environ.pop("http_proxy", None)
            os.environ.pop("https_proxy", None)

        if token:
            os.environ["TELEGRAM_BOT_TOKEN"] = token
            self._had_gui_token = True
        elif self._had_gui_token:
            os.environ.pop("TELEGRAM_BOT_TOKEN", None)
            self._had_gui_token = False

        self.start_btn.configure(state="disabled", text="转换中…")
        self.log.configure(state="normal")
        self.log.delete(1.0, tk.END)
        self.log.configure(state="disabled")

        def run():
            class Redirector:
                def __init__(self, fn): self.fn = fn
                def write(self, s): self.fn(s)
                def flush(self): pass

            old = sys.stdout
            sys.stdout = Redirector(self._log_write)
            try:
                if x2gif.is_x_url(url):
                    x2gif.run(url)
                elif "line.me" in url or "store.line" in url.lower():
                    line2gif.run(url)
                else:
                    sticker2gif.run(url)
            except SystemExit:
                pass
            except Exception as e:
                self._log_write(f"\n❌ 出错了：{e}\n")
            finally:
                sys.stdout = old
                self.after(0, lambda: self.start_btn.configure(
                    state="normal", text="⚡  开始转换"))

        threading.Thread(target=run, daemon=True).start()


if __name__ == "__main__":
    app = App()
    app.mainloop()
