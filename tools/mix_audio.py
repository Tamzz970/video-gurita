#!/usr/bin/env python3
"""usage: mix_audio.py <name> [--len 54.25]
Mixes voice + sound effects into engine/public/<name>/mix.mp3 (the GitHub workflow muxes the file named in engine/video.config.json "audio").
Reads 02-videos/<name>/voice.* and 02-videos/<name>/sfx-events.json:  [{"t": 5.1, "file": "02-water-jet", "level": "accent", "trim": 3.0}, ...]
levels (mean loudness relative to the voice): bed -14 dB, quiet -11, medium -8, accent -6. Each file is auto-normalised to its level (peaks capped), faded in/out.
A file named "*bed*" (or "loop": true) is looped with 1.5 s crossfades to cover the whole video. Output is limited to avoid clipping."""
import sys, os, re, json, glob, subprocess
name = sys.argv[1]; L = float(sys.argv[sys.argv.index("--len") + 1]) if "--len" in sys.argv else None
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); vd = os.path.join(root, "02-videos", name)
voice = glob.glob(os.path.join(vd, "voice.*"))[0]; ev = json.load(open(os.path.join(vd, "sfx-events.json")))
def run(*a): return subprocess.run(a, capture_output=True, text=True)
def probe(f): return float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f).stdout)
def vol(f):
    o = run("ffmpeg", "-hide_banner", "-i", f, "-af", "volumedetect", "-f", "null", "-").stderr
    return float(re.search(r"mean_volume: (-?[\d.]+)", o).group(1)), float(re.search(r"max_volume: (-?[\d.]+)", o).group(1))
vdur = probe(voice); L = L or vdur + 0.05; vm, _ = vol(voice)
REL = {"bed": -14, "quiet": -11, "medium": -8, "accent": -6}
ins = [voice]; fc = ["[0:a]aformat=sample_rates=44100:channel_layouts=stereo[v]"]; labels = ["[v]"]
for i, e in enumerate(ev, 1):
    f = glob.glob(os.path.join(vd, "sfx", e["file"] + ".*"))[0]; d = probe(f); mean, mx = vol(f); tr = min(e.get("trim", d), d)
    gain = min(vm + REL[e["level"]] - mean, -3.0 - mx)                      # hit target, never push peaks above -3 dB
    if e.get("loop") or "bed" in e["file"]:
        n = int(L // (d - 1.5)) + 2; tmp = f"/tmp/_bed_{name}.wav"; cmd = ["ffmpeg", "-y", "-loglevel", "error"]
        for _ in range(n): cmd += ["-i", f]
        chain = "[0:a][1:a]acrossfade=d=1.5[x1];" + "".join(f"[x{k}][{k+1}:a]acrossfade=d=1.5[x{k+1}];" for k in range(1, n - 1))
        run(*cmd, "-filter_complex", chain.rstrip(";"), "-map", f"[x{n-1}]", tmp); f = tmp; tr = L; d = L
        fx = f"atrim=0:{L},afade=t=in:d=1.0,afade=t=out:st={L-2:.2f}:d=2.0"
    else: fx = f"atrim=0:{tr},afade=t=in:d=0.06,afade=t=out:st={max(tr-0.5,0):.2f}:d=0.5"
    ins.append(f); ms = int(e["t"] * 1000)
    fc.append(f"[{i}:a]aformat=sample_rates=44100:channel_layouts=stereo,{fx},volume={gain:.1f}dB,adelay={ms}|{ms}[s{i}]"); labels.append(f"[s{i}]")
out = os.path.join(root, "engine", "public", name, "mix.mp3"); os.makedirs(os.path.dirname(out), exist_ok=True)
fc.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=longest,atrim=0:{L},afade=t=out:st={L-0.8:.2f}:d=0.8,alimiter=limit=0.89[m]")
cmd = ["ffmpeg", "-y", "-loglevel", "error"]
for f in ins: cmd += ["-i", f]
r = run(*cmd, "-filter_complex", ";".join(fc), "-map", "[m]", "-c:a", "libmp3lame", "-b:a", "256k", out)
if r.returncode: sys.exit(r.stderr)
m, mx = vol(out); print(f"OK {out}  {probe(out):.2f}s  mean {m} dB  peak {mx} dB  ({len(ev)} sounds + voice)")
