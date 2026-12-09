"""Audio (Telugu/Hindi/English) to text transcript. Voice is off until STT_PROVIDER is configured."""

import os


def transcribe(audio_bytes: bytes, language: str = "en") -> str:
    """Turn recorded audio into a transcript. No network calls are made here."""
    provider = os.environ.get("STT_PROVIDER", "").strip()
    if not provider:
        raise RuntimeError("Voice input is not configured. Type your situation instead.")
    raise NotImplementedError(f"STT provider '{provider}' is not implemented yet.")
