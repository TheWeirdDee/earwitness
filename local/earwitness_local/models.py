"""The two models. They download once, then nothing here needs a network."""

from __future__ import annotations

import hashlib
import os
import shutil
import tarfile
import time
import urllib.error
import urllib.request
from http.client import HTTPException
from pathlib import Path

WHISPER = "Systran/faster-whisper-small.en"
WHISPER_REVISION = "d1d751a5f8271d482d14ca55d9e2deeebbae577f"
PARAKEET = "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
PARAKEET_URL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/{PARAKEET}.tar.bz2"
PARAKEET_SHA256 = "32138e576b4f074155bb3c51f3a7c242c741948b5fce2c6e670cfbf43ccd4775"
PARAKEET_FILES = ("encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt")


def home() -> Path:
    return Path(os.environ.get("EARWITNESS_MODELS") or Path.home() / ".cache" / "earwitness")


def whisper_folder() -> Path:
    folder = home() / "faster-whisper-small.en"
    if not (folder / "ready").exists():
        from huggingface_hub import snapshot_download

        print("  Downloading Whisper small.en, 464 MB, once")
        try:
            snapshot_download(WHISPER, revision=WHISPER_REVISION, local_dir=folder)
        except OSError as error:
            raise SystemExit("The download stopped. Check your connection, then run the command again to carry on.") from error
        (folder / "ready").touch()
    return folder


def parakeet_folder() -> Path:
    folder = home() / PARAKEET
    if (folder / "ready").exists():
        return folder
    home().mkdir(parents=True, exist_ok=True)
    archive = home() / f"{PARAKEET}.tar.bz2"
    print("  Downloading Parakeet, 460 MB, once")
    if not archive.exists() or _sha256(archive) != PARAKEET_SHA256:
        _download(PARAKEET_URL, archive)
    if _sha256(archive) != PARAKEET_SHA256:
        archive.unlink()
        raise SystemExit("The Parakeet download arrived damaged. Run the command again.")
    with tarfile.open(archive) as tar:
        tar.extractall(home(), filter="data")
    if not all((folder / name).exists() for name in PARAKEET_FILES):
        raise SystemExit("The Parakeet download is missing files. Run the command again.")
    (folder / "ready").touch()
    archive.unlink()
    return folder


def _sha256(path: Path) -> str:
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def _download(url: str, to: Path, wait: float = 2) -> None:
    """Carries on from where a dropped connection left it, for as long as each try brings something new."""
    part = to.with_suffix(".part")
    most = idle = 0
    while True:
        have = part.stat().st_size if part.exists() else 0
        try:
            request = urllib.request.Request(url, headers={"Range": f"bytes={have}-"} if have else {})
            with urllib.request.urlopen(request, timeout=60) as response, part.open("ab" if response.status == 206 else "wb") as file:
                shutil.copyfileobj(response, file, 1 << 20)
                whole = (have if response.status == 206 else 0) + int(response.headers.get("Content-Length") or 0)
            # A connection that drops looks just like the end of the file, so the size is what tells them apart.
            if part.stat().st_size < whole:
                raise OSError("the connection was dropped")
            part.replace(to)
            return
        except (OSError, HTTPException) as error:
            if isinstance(error, urllib.error.HTTPError) and error.code == 416:
                # Nothing is left to send: everything arrived before an earlier run was stopped.
                part.replace(to)
                return
            now = max(have, part.stat().st_size if part.exists() else 0)
            most, idle = (now, 0) if now > most else (most, idle + 1)
            # A missing file stays missing. With no connection at all, three tries are enough to say so.
            if idle == 3 or (isinstance(error, urllib.error.HTTPError) and error.code in (401, 403, 404, 410)):
                raise SystemExit(f"The download stopped: {error}. Check your connection, then run the command again to carry on.") from error
            print("  The connection dropped. Trying again.")
            time.sleep((idle + 1) * wait)
