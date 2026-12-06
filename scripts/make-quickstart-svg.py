# SPDX-FileCopyrightText: 2026 Lukas Stoll
# SPDX-License-Identifier: MIT
"""Writes the terminal cards of the README quick start from the real CLI output.

    python3 -I scripts/make-quickstart-svg.py           writes assets/quickstart-dark.svg and -light.svg
    python3 -I scripts/make-quickstart-svg.py --check   fails when the committed cards differ

Needs `pnpm build` first. Standard library only. The CLI runs in a temporary folder (its "pnyx create" progress lines are left out) and
the output is wrapped at 80 columns. `new` runs in a pseudo terminal with the answers given as flags, so the real banner prints (static, because the first-run marker is
set in a temporary state folder, and without colour, which the card paints itself). The token of the `dev` links is shortened to "...".
"""
import fcntl
import os
import pty
import struct
import termios
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
BIN = ROOT / "packages/cli/dist/bin.js"
COLUMNS = 80
CHAR_W = 7.8  # px per character at 13 px in a monospace stack
LINE_H = 20
PAD = 28
HEAD_H = 44
FONT = "ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace"
# Margin 2, mark 18 columns, gap 3: where the wordmark starts in a logo row.
BANNER_MARK_COLUMNS = 23
URL = re.compile(r"https?://\S+")
ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")

THEMES = {
    "dark": dict(bg="#14151a", edge="#2a2c35", fg="#e8e9ee", muted="#8a8d99", accent="#8fb0ff", mint="#2dd4bf"),
    "light": dict(bg="#f7f7f9", edge="#dcdde3", fg="#1b1c21", muted="#6a6d79", accent="#2646c8", mint="#0f766e"),
}


AGENT_VARS = ("CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CODEX_SANDBOX", "GEMINI_CLI", "CURSOR_AGENT",
              "OPENCODE", "GOOSE_TERMINAL", "AGENT", "PNYX_AGENT_SESSION", "CI", "FORCE_COLOR")


def clean_env(state):
    env = {k: v for k, v in os.environ.items() if k not in AGENT_VARS}
    env.update(NO_COLOR="1", XDG_STATE_HOME=str(state), TERM="xterm-256color")
    return env


def run(args, cwd, state):
    """Runs in a pseudo terminal, so the banner prints. The first-run marker keeps it static."""
    marker = state / "pnyx" / "banner-shown"
    marker.parent.mkdir(parents=True, exist_ok=True)
    marker.write_text("")
    pid, fd = pty.fork()
    if pid == 0:
        os.chdir(cwd)
        os.execvpe("node", ["node", str(BIN), *args], clean_env(state))
    # A terminal of the usual size, or the banner would pick its compact form.
    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 40, COLUMNS, 0, 0))
    chunks = []
    while True:
        try:
            data = os.read(fd, 65536)
        except OSError:
            break
        if not data:
            break
        chunks.append(data)
    _, status = os.waitpid(pid, 0)
    out = b"".join(chunks).decode("utf-8", "replace")
    if os.waitstatus_to_exitcode(status) != 0:
        sys.exit(f"{' '.join(args)} failed:\n{out}")
    return out


def dev(cwd, state):
    env = clean_env(state)
    p = subprocess.Popen(["node", str(BIN), "dev"], cwd=cwd, env=env, text=True,
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    seen = []
    deadline = time.time() + 30
    while time.time() < deadline and sum("http://" in s for s in seen) < 2:
        line = p.stdout.readline()
        if line == "":
            break
        seen.append(line)
    p.send_signal(signal.SIGINT)
    try:
        p.wait(timeout=10)
    except subprocess.TimeoutExpired:
        p.kill()
    return "".join(seen)


def clean(text):
    lines = []
    for raw in ANSI.sub("", text).replace("\r", "").split("\n"):
        raw = re.sub(r"#token=\S+", "#token=...", raw.rstrip())
        if raw == "" or raw.startswith("pnyx create "):
            continue
        while len(raw) > COLUMNS:
            lines.append(raw[:COLUMNS])
            raw = "  " + raw[COLUMNS:]
        lines.append(raw)
    return lines


def capture():
    """Returns [(kind, text)] with kind `cmd` or `out`."""
    tmp = Path(tempfile.mkdtemp(prefix="pnyx-card-"))
    try:
        state = tmp / "state"
        work = tmp / "work"
        work.mkdir()
        rows = [("cmd", 'npx @pnyx/cli new my-talk --yes --title "Why decks are text"')]
        rows += [("out", t) for t in clean(run(["new", "my-talk", "--yes", "--title", "Why decks are text"], work, state))]
        rows += [("cmd", "cd my-talk"), ("cmd", "npx @pnyx/cli dev")]
        rows += [("out", t) for t in clean(dev(work / "my-talk", state))]
        return rows
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def tspans(text, c, base):
    out, pos = [], 0
    for m in URL.finditer(text):
        out.append(f'<tspan fill="{base}">{escape(text[pos:m.start()])}</tspan>')
        out.append(f'<tspan fill="{c["accent"]}">{escape(m.group(0))}</tspan>')
        pos = m.end()
    out.append(f'<tspan fill="{base}">{escape(text[pos:])}</tspan>')
    return "".join(out)


def card(rows, c):
    width = round(COLUMNS * CHAR_W + 2 * PAD)
    height = HEAD_H + len(rows) * LINE_H + PAD
    body = []
    for i, (kind, text) in enumerate(rows):
        y = HEAD_H + 6 + i * LINE_H + 14
        if kind == "cmd":
            line = f'<tspan fill="{c["fg"]}">$ </tspan><tspan fill="{c["fg"]}">{escape(text)}</tspan>'
        elif re.search("[\u2580\u2584\u2588]", text) or "agent-made" in text:
            # A row of the logo: the mark is plain, the wordmark is mint (the terminal shows a gradient).
            split = BANNER_MARK_COLUMNS
            rest = c["muted"] if "agent-made" in text else c["mint"]
            line = (f'<tspan fill="{c["fg"]}">{escape(text[:split])}</tspan>'
                    f'<tspan fill="{rest}">{escape(text[split:])}</tspan>')
        else:
            line = tspans(text, c, c["muted"])
        body.append(f'<text x="{PAD}" y="{y}" xml:space="preserve">{line}</text>')
    label = "Terminal: " + "; ".join(t for k, t in rows if k == "cmd")
    aria = escape(label, {'"': "&quot;"})
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" '
        f'height="{height}" role="img" aria-label="{aria}">\n'
        f'<rect x=".5" y=".5" width="{width - 1}" height="{height - 1}" rx="12" fill="{c["bg"]}" stroke="{c["edge"]}"/>\n'
        f'<text x="{width / 2}" y="28" text-anchor="middle" font-family="{FONT}" font-size="12" '
        f'fill="{c["muted"]}">~/my-talk</text>\n'
        f'<line x1="0" y1="{HEAD_H}" x2="{width}" y2="{HEAD_H}" stroke="{c["edge"]}"/>\n'
        f'<g font-family="{FONT}" font-size="13">\n' + "\n".join(body) + "\n</g>\n</svg>\n"
    )


def main():
    if not BIN.exists():
        sys.exit("Run `pnpm build` first.")
    rows = capture()
    files = {ROOT / f"assets/quickstart-{n}.svg": card(rows, c) for n, c in THEMES.items()}
    if "--check" in sys.argv:
        stale = [str(p.relative_to(ROOT)) for p, s in files.items()
                 if not p.exists() or p.read_text() != s]
        if stale:
            sys.exit("Stale: " + ", ".join(stale) + "\nRun: python3 -I scripts/make-quickstart-svg.py")
        print("quickstart cards: up to date")
        return
    for p, s in files.items():
        p.write_text(s)
        print(f"{p.relative_to(ROOT)}: {len(s.encode())} bytes")


main()
