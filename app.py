import customtkinter as ctk
import tkinter as tk
from tkinter import filedialog, scrolledtext
import threading
import sys
import os

import sticker2gif
import line2gif
import x2gif
from runtime_paths import (
    open_folder,
    proxy_is_reachable,
    save_bot_token,
    save_output_root,
    save_proxy_port,
    saved_bot_token,
    saved_proxy_port,
    selected_output_root,
)

PRIMARY      = "#5E9E64"
PRIMARY_DARK = "#4d8a53"
SUCCESS      = "#4CAF50"
CARD         = "#FFFFFF"
BORDER       = "#E5E7EB"
BG           = "#F7F8FA"
TEXT         = "#1F2937"
TEXT_MUTED   = "#6B7280"

# 日志框行数：折叠高级设置时的常规高度，以及展开时的压缩高度
LOG_ROWS         = 5
LOG_ROWS_COMPACT = 2


class App(ctk.CTk):
    def __init__(self):
        super().__init__()
        ctk.set_appearance_mode("light")
        ctk.set_default_color_theme("green")

        self.title("翁叔表情包转 GIF")
        self.geometry("820x755")
        self.minsize(700, 700)
        self.resizable(True, True)
        self.configure(fg_color=BG)
        self.output_dir = selected_output_root()
        self.saved_token = saved_bot_token()
        self.saved_port = saved_proxy_port()

        self._build_header()
        self._build_input()
        self._build_button()
        self._build_log()
        self._build_bottom()
        self._build_advanced()
        self._build_footer()

        self.protocol("WM_DELETE_WINDOW", self._on_close)

    def _on_close(self):
        # 关窗时焦点可能仍在输入框，FocusOut 不一定触发，这里兜底保存
        self._persist_token()
        self._persist_port()
        self.destroy()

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

        output_row = ctk.CTkFrame(box, fg_color="transparent")
        output_row.pack(fill="x", padx=16, pady=(0, 12))
        ctk.CTkLabel(output_row, text="输出目录",
            font=ctk.CTkFont(family="PingFang SC", size=12),
            text_color=TEXT_MUTED, width=52, anchor="w").pack(side="left")
        self.output_dir_lbl = ctk.CTkLabel(output_row, text=str(self.output_dir),
            font=ctk.CTkFont(family="Menlo", size=11), text_color=TEXT,
            fg_color=BG, corner_radius=8, anchor="w")
        self.output_dir_lbl.pack(side="left", fill="x", expand=True, padx=(8, 8), ipady=8)
        ctk.CTkButton(output_row, text="选择…", width=72, height=34,
            font=ctk.CTkFont(family="PingFang SC", size=12),
            fg_color="#F0F7F0", hover_color="#DDEDDD", text_color=PRIMARY,
            command=self.choose_output).pack(side="right")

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
            wrap="word",
            height=LOG_ROWS)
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

        self.toggle_frame = ctk.CTkFrame(self, fg_color=CARD, corner_radius=12,
                                         border_width=1, border_color=BORDER)
        self.toggle_frame.pack(fill="x", padx=20)
        toggle_frame = self.toggle_frame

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
        if self.saved_port:
            self.port_entry.insert(0, self.saved_port)
        self.port_entry.pack(side="left", padx=(8, 12))
        self.port_entry.bind("<FocusOut>", lambda e: self._persist_port())

        ctk.CTkLabel(port_row,
            text="留空表示直连；Telegram 和 X 仅在需要 HTTP 代理时填写",
            font=ctk.CTkFont(family="PingFang SC", size=11),
            text_color=TEXT_MUTED).pack(side="left")

        token_row = ctk.CTkFrame(self.adv_frame, fg_color="transparent")
        token_row.pack(fill="x", padx=20, pady=(0, 12))

        ctk.CTkLabel(token_row, text="TG Token",
            font=ctk.CTkFont(family="PingFang SC", size=12),
            text_color=TEXT_MUTED, width=70, anchor="w").pack(side="left")

        self.token_entry = ctk.CTkEntry(token_row,
            placeholder_text="仅 Telegram 需要，填一次即自动记住（X 和 LINE 无需填写）",
            font=ctk.CTkFont(family="Menlo", size=12),
            height=34, corner_radius=8,
            fg_color=BG, border_color=BORDER, text_color=TEXT,
            show="*")
        self.token_entry.pack(side="left", fill="x", expand=True, padx=(8, 0))
        if self.saved_token:
            self.token_entry.insert(0, self.saved_token)
        # 失焦即保存，避免填完没转换就关掉窗口导致丢失
        self.token_entry.bind("<FocusOut>", lambda e: self._persist_token())

    def _persist_token(self):
        token = self.token_entry.get().strip()
        if token != self.saved_token:
            save_bot_token(token)
            self.saved_token = token

    def _persist_port(self):
        port = self.port_entry.get().strip()
        if port != self.saved_port:
            save_proxy_port(port)
            self.saved_port = port

    def _toggle_advanced(self):
        if self.adv_open.get():
            self.adv_frame.pack_forget()
            self.adv_arrow.configure(text="∨")
            self.adv_open.set(False)
            # 收起时把日志框还原，重新占满剩余空间
            self.log.configure(height=LOG_ROWS)
        else:
            self.adv_frame.pack(fill="x", after=self.toggle_frame)
            self.adv_arrow.configure(text="∧")
            self.adv_open.set(True)
            # 展开时压缩日志框，保证整体不超出屏幕可用高度
            self.log.configure(height=LOG_ROWS_COMPACT)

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

    def choose_output(self):
        directory = filedialog.askdirectory(
            parent=self,
            title="选择 GIF 输出目录",
            initialdir=str(self.output_dir),
        )
        if directory:
            self.output_dir = save_output_root(directory)
            self.output_dir_lbl.configure(text=str(self.output_dir))

    def open_output(self):
        open_folder(self.output_dir)

    def _log_write(self, text):
        # 兜底：所有进入日志区的文本都过一遍脱敏，防止截图泄露 Token
        text = sticker2gif.redact(text)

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
        if port.isdigit():
            if not proxy_is_reachable(port):
                self._log_write(
                    f"❌ 代理端口 {port} 没有响应，请确认代理软件已开启并使用该端口。\n"
                    "   如果你的代理是 TUN / 增强模式，请清空端口框改用直连。\n"
                )
                return
            os.environ["http_proxy"]  = f"http://127.0.0.1:{port}"
            os.environ["https_proxy"] = f"http://127.0.0.1:{port}"
            os.environ["PROXY_PORT"] = port
        else:
            # 清空端口后要一并清掉环境变量，否则上次的设置会残留在进程里
            for key in ("http_proxy", "https_proxy", "PROXY_PORT"):
                os.environ.pop(key, None)
        self._persist_port()

        token = self.token_entry.get().strip()
        if token:
            os.environ["TELEGRAM_BOT_TOKEN"] = token
        else:
            os.environ.pop("TELEGRAM_BOT_TOKEN", None)
        self._persist_token()

        output_dir = self.output_dir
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
                    x2gif.run(url, output_dir)
                elif "line.me" in url or "store.line" in url.lower():
                    line2gif.run(url, output_dir)
                else:
                    sticker2gif.run(url, output_dir)
            except SystemExit:
                pass
            except Exception as e:
                self._log_write(f"\n❌ 出错了：{sticker2gif.redact(e)}\n")
            finally:
                sys.stdout = old
                self.after(0, lambda: self.start_btn.configure(
                    state="normal", text="⚡  开始转换"))

        threading.Thread(target=run, daemon=True).start()


if __name__ == "__main__":
    app = App()
    app.mainloop()
