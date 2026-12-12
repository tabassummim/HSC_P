"""Film an explainer page to MP4 (one video, muxed with each narration voice).

Usage:  python tools/render_video.py docs/explainers/newton-2nd-law
Output: <folder>/video-female.mp4, <folder>/video-male.mp4
Steps the page clock frame by frame (?film mode), grabs JPEG frames from the canvas,
encodes one file per scene, joins them without re-encoding, then adds each narration.
"""
import asyncio, base64, functools, http.server, os, subprocess, sys, threading

FPS = 30
ENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS)]


def serve(directory, port=8802):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=directory)
    h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def film(url, outdir):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1280, "height": 720})
        await pg.goto(url + "?film")
        await pg.wait_for_function("window.EX && window.EX.ready", timeout=30000)
        scenes = await pg.evaluate("EX.scenes.map(s => [s.start, s.dur])")
        parts = []
        for i, (start, dur) in enumerate(scenes):
            final = os.path.join(outdir, f"scene{i:02d}.mp4")
            parts.append(final)
            if os.path.exists(final):
                continue
            tmp = final.replace(".mp4", ".part.mp4")
            ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", str(FPS),
                                   "-c:v", "mjpeg", "-i", "-", *ENC, tmp], stdin=subprocess.PIPE)
            n = round(dur * FPS)
            for f0 in range(0, n, 30):
                frames = await pg.evaluate(f"""(() => {{ const out = [];
                    for (let f = {f0}; f < Math.min({n}, {f0} + 30); f++) {{
                      EX.seek({start} + f / {FPS});
                      out.push(EX.canvas.toDataURL('image/jpeg', 0.92).split(',')[1]); }}
                    return out; }})()""")
                for fr in frames:
                    ff.stdin.write(base64.b64decode(fr))
            ff.stdin.close()
            if ff.wait() == 0:
                os.replace(tmp, final)
            print(f"scene {i + 1}/{len(scenes)} done", flush=True)
        await b.close()
        return parts


def main(folder):
    folder = os.path.abspath(folder)
    docs = os.path.dirname(os.path.dirname(folder))
    work = os.path.join(folder, ".render"); os.makedirs(work, exist_ok=True)
    srv = serve(docs)
    rel = os.path.relpath(folder, docs).replace(os.sep, "/")
    parts = asyncio.run(film(f"http://127.0.0.1:8802/{rel}/index.html", work))
    srv.shutdown()
    lst = os.path.join(work, "list.txt")
    open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    silent = os.path.join(work, "silent.mp4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", silent], check=True)
    for v in ("female", "male"):
        a = os.path.join(folder, f"narration-{v}.mp3")
        out = os.path.join(folder, f"video-{v}.mp4")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", silent, "-i", a, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-shortest", out], check=True)
        print("wrote", out)


if __name__ == "__main__":
    main(sys.argv[1])
