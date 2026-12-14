"""Prefix an authorized capture.gd command with 'uv run --with pillow scripts/check-kissa-capture.py'.

Keep its -- ABSOLUTE_NEW_DIR MODE WIDTH HEIGHT [VIEWS [SAMPLES]] arguments.
This runs the supplied command as-is. It provides no window isolation.
"""

import json
import math
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image

VIEWS = ("overview", "cafe", "bus", "puddle", "hero")
FAILURE = re.compile(
    r"error|check_failed|\bfail(?:ed|ure)?\b|fatal|timeout|timed out|crash|"
    r"segmentation fault|abort|device lost|material is null|\bleak(?:ed|s|ing)?\b",
    re.IGNORECASE,
)
METAL_WAIT = re.compile(r"[ \t]+at: wait \(drivers/metal/rendering_device_driver_metal3\.cpp:\d+\)")


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def check_log(result, folder, mode, size):
    (folder / "log").write_bytes(result.stdout)
    (folder / "exit-code").write_text(f"{result.returncode}\n")
    log = re.sub(r"\x1b\[[0-9;]*m", "", result.stdout.decode())
    # Keep the raw log. Only the exact driver diagnostic pair is allowed during warmup.
    lines = log.splitlines()
    problems = []
    startup = True
    fences = 0
    for index, line in enumerate(lines):
        if line.startswith("FRAME "):
            startup = False
        if (
            startup
            and fences < 2
            and line == "ERROR: timeout waiting for fence"
            and index + 1 < len(lines)
            and METAL_WAIT.fullmatch(lines[index + 1])
        ):
            fences += 1
            continue
        if FAILURE.search(line):
            problems.append(line)
    if fences:
        print(f"Metal startup fence timeouts before FRAME: {fences}", flush=True)
    if result.returncode:
        problems.append(f"process exit {result.returncode}")
    require(not problems, "\n".join(problems))
    require(
        re.search(r"^Metal .* - Forward\+ - Using Device", log, re.MULTILINE),
        "missing Metal device",
    )
    require("\nRendering metal forward_plus " in log, "missing renderer")
    require(f"\nFRAME {size} " in log, "missing or wrong viewport")
    require(
        log.count("CAPTURE END ") == 1 and log.endswith(f"\nCAPTURE END {mode}\n"),
        "missing, conflicting or non-final end marker",
    )


def check_files(folder, mode, size, samples):
    def report(name):
        data = json.loads((folder / f"{name}.json").read_text())
        require(isinstance(data, dict), f"invalid {name}.json")
        return data

    def frame(name, encoding):
        if encoding == "PNG":
            with Image.open(folder / name, formats=[encoding]) as image:
                image.verify()
        with Image.open(folder / name, formats=[encoding]) as image:
            require(image.size == size, f"wrong dimensions in {name}")
            image.load()

    if mode == "film":
        for index in range(300):
            frame(f"{index:04d}.jpg", "JPEG")
        return
    if mode in ("shots", "match"):
        poses = report("poses")
        for view in VIEWS:
            frame(f"{view}.png", "PNG")
            pose = poses[view]
            require(
                len(pose) == 13 and all(map(math.isfinite, pose)),
                f"invalid pose {view}",
            )
        if mode == "match":
            return
    if mode == "base":
        frame("base.png", "PNG")
    runtime = report("runtime")
    require(
        runtime["renderer"] == "metal" and runtime["viewport"] == list(size),
        "invalid runtime",
    )
    benchmarks = {
        "base": {"base": 420},
        "shots": {"shot-speed": 180},
        "speed": {"overview-speed": samples, "hero-speed": samples},
    }
    for name, count in benchmarks[mode].items():
        stats = report(name)
        require(
            stats["dimensions"] == list(size)
            and stats["requested"] == count == len(stats["times_ms"])
            and all(map(math.isfinite, stats["times_ms"]))
            and stats["drawn"] > 0
            and abs(stats["drawn"] - count) < 4
            and 0 < stats["real_fps"] < math.inf,
            f"incomplete {name}.json",
        )


def main(command):
    if "--" not in command:
        raise SystemExit(__doc__)
    arguments = command[command.index("--") + 1 :]
    folder_name, mode, width, height, *extra = arguments
    folder = Path(folder_name)
    size = int(width), int(height)
    require(mode != "speed" or len(extra) == 2, "speed needs views and sample count")
    samples = int(extra[1]) if mode == "speed" else None
    require(folder.is_absolute(), "use an absolute output directory")
    require(mode in ("base", "match", "shots", "speed", "film"), "unknown capture mode")
    require(min(size) > 0 and (samples is None or samples > 0), "invalid size or count")
    require(mode == "base" or extra, "missing views file argument")
    folder.mkdir()
    result = subprocess.run(
        command, check=False, stdout=subprocess.PIPE, stderr=subprocess.STDOUT
    )
    check_log(result, folder, mode, size)
    check_files(folder, mode, size, samples)
    print(f"CAPTURE INTEGRITY PASS {mode} {folder}")


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except (OSError, ValueError, KeyError, TypeError, IndexError) as error:
        sys.exit(f"CAPTURE INTEGRITY FAIL: {error}")
