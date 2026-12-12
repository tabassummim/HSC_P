"""Build Bangla narration for an explainer, in both voices.

Usage:  python tools/build_narration.py docs/explainers/newton-2nd-law
Needs:  pip install edge-tts playwright ; playwright install chromium ; ffmpeg

1. Opens the explainer page, reads every narration line (speech text + min time).
2. Synthesises each line with Microsoft neural voices (female + male), cached in .tts-cache/.
3. Uses the longer of the two clips per line as the timing, writes timing.json.
4. Lays the clips on one timeline per voice -> narration-female.mp3 / narration-male.mp3
"""
import asyncio, hashlib, json, os, subprocess, sys, threading, http.server, functools
import numpy as np

VOICES = {"female": "bn-BD-NabanitaNeural", "male": "bn-BD-PradeepNeural"}
RATE = "-6%"
SR = 24000
LEAD, GAP, TAIL = 0.6, 0.45, 0.9           # must match player.js
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, ".tts-cache")


def serve(directory, port=8799):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=directory)
    h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def read_lines(url):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        await pg.goto(url + "?film")
        await pg.wait_for_function("window.EX && window.EX.ready", timeout=30000)
        data = await pg.evaluate("""EX.scenes.map(s => s.lines.map(l => typeof l === 'string'
              ? {s: l, min: 0} : {s: l.s || l.c, min: l.min || 0}))""")
        await b.close()
        return data


def tts(text, voice):
    os.makedirs(CACHE, exist_ok=True)
    key = hashlib.sha1(f"{voice}|{RATE}|{text}".encode()).hexdigest()[:16]
    out = os.path.join(CACHE, f"{key}.mp3")
    if not os.path.exists(out) or os.path.getsize(out) == 0:
        cmd = ["edge-tts", "--voice", voice, f"--rate={RATE}", "--text", text, "--write-media", out]
        proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
        if proxy:
            cmd[1:1] = ["--proxy", proxy]
        subprocess.run(cmd, check=True, capture_output=True)
    return out


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
                         check=True, capture_output=True).stdout
    a = np.frombuffer(raw, dtype=np.int16).astype(np.float32)
    nz = np.nonzero(np.abs(a) > 200)[0]                      # trim silence at both ends
    return a[max(0, nz[0] - 600): nz[-1] + 1200] if len(nz) else a


def main(folder):
    folder = os.path.abspath(folder)
    docs = os.path.dirname(os.path.dirname(folder))
    srv = serve(docs)
    rel = os.path.relpath(folder, docs).replace(os.sep, "/")
    scenes = asyncio.run(read_lines(f"http://127.0.0.1:8799/{rel}/index.html"))
    srv.shutdown()

    clips = {v: [[decode(tts(l["s"], VOICES[v])) for l in sc] for sc in scenes] for v in VOICES}
    durs = [[max(len(clips[v][i][k]) for v in VOICES) / SR for k in range(len(sc))] for i, sc in enumerate(scenes)]

    # same layout as player.js
    starts, total = [], 0.0
    for i, sc in enumerate(scenes):
        tt, row = LEAD, []
        for k, l in enumerate(sc):
            row.append(total + tt)
            tt += max(durs[i][k] + GAP, l["min"])
        starts.append(row)
        total += tt + TAIL

    for v in VOICES:
        track = np.zeros(int(total * SR) + SR, dtype=np.float32)
        for i, sc in enumerate(scenes):
            for k in range(len(sc)):
                c = clips[v][i][k]; s = int(starts[i][k] * SR)
                track[s:s + len(c)] += c
        pcm = np.clip(track, -32768, 32767).astype(np.int16).tobytes()
        out = os.path.join(folder, f"narration-{v}.mp3")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-b:a", "96k", out], input=pcm, check=True)
        print("wrote", out)

    json.dump({"durs": [[round(d, 3) for d in r] for r in durs],
               "audio": {v: f"narration-{v}.mp3" for v in VOICES},
               "total": round(total, 2)},
              open(os.path.join(folder, "timing.json"), "w"), ensure_ascii=False, indent=1)
    print(f"timing.json written, total {total/60:.1f} min")


if __name__ == "__main__":
    main(sys.argv[1])
