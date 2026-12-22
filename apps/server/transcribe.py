"""Transcribe one audio file with faster-whisper and print the text. Usage: transcribe.py <model> <file>"""
import sys

from faster_whisper import WhisperModel

model = WhisperModel(sys.argv[1], device="cpu", compute_type="int8")
segments, _ = model.transcribe(sys.argv[2], language="en", vad_filter=True)
print(" ".join(s.text.strip() for s in segments))
