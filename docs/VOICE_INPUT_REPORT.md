# Voice input report

Date: 2026-12-09. Updated: 2026-12-10.
Scope: the "Speak instead" button in the input screen.

## Status now

Voice input works with the browser Web Speech API. The browser turns speech into text on the
device. No audio goes to our server. The page writes the words into the text box and runs the
normal check. The broken upload path is gone, together with `/api/voice-evaluate`, `engine/stt.py`
and its `501` test.

What changed on 2026-12-10:

- `app/src/components/Input.jsx` uses `SpeechRecognition` (`webkitSpeechRecognition` in older Chrome).
  The language tag follows the chosen language: `en-IN`, `te-IN` or `hi-IN`. The text appears in the
  box while the user speaks. When speech ends, the page calls `analyze()`.
- `app/src/i18n.js` has new messages for "listening", "no speech", "microphone denied",
  "network error", "stopped" and "browser not supported", in English, Telugu and Hindi.
- `app/src/api.js`: `transcribe()` removed.
- `api/main.py`: `/api/voice-evaluate` removed.
- `engine/stt.py`: deleted.
- `tests/test_api.py`: the `501` voice test removed.

Limits: Chrome and Edge only. It needs an internet connection, because Chrome sends the audio to
Google. Telugu and Hindi accuracy is moderate. Firefox users keep the typed flow and do not see the
button.

## 1. What I checked before the fix

| Check | How | Result |
| --- | --- | --- |
| Button starts a recording | Clicked "Speak instead" in the browser | Pass. The button changed to "Stop recording". |
| Button sends the audio | Clicked "Stop recording" | Pass. The page sent `POST /api/voice-evaluate`. |
| Server response | Read the network log | `501` with detail "Voice input is not configured. Type your situation instead." |
| Error shown to the user | Read the alert banner | Pass. The page showed "Voice input is not set up yet. Please type your situation." |
| Server alone | `curl -F audio=@file -F language=en /api/voice-evaluate` | `501`. Same message. |
| Browser support | Read the browser objects | `MediaRecorder` yes. `getUserMedia` yes. `SpeechRecognition` yes. The page is a secure context (localhost). |
| Code path | Read `engine/stt.py` and `api/main.py` | The endpoint always failed. |

## 2. Why it did not work

1. **There was no speech-to-text engine behind the endpoint.**
   `engine/stt.py` read `STT_PROVIDER` from the environment. If the value was empty, it raised
   `RuntimeError`. If the value was set, it raised `NotImplementedError`.
   `api/main.py` turned both errors into HTTP `501`.
2. **The button still recorded and uploaded.**
   The browser did the work, waited for the answer, then showed an error.
3. **A test locked the broken state.**
   `tests/test_api.py::test_voice_endpoint_is_not_implemented_without_a_provider` asserted `501`.

## 3. The two free options

### Option A: browser Web Speech API (chosen)

The browser does speech-to-text. No key, no server, no audio upload, no cost.
Small change, and the test browser supports it. Limits: Chrome and Edge only, needs internet,
moderate accuracy for Telugu and Hindi.

### Option B: server speech-to-text (not chosen)

`faster-whisper` (MIT licence, CPU). The audio stays on the machine. It needs `ffmpeg`, a large
model download and about 1 GB more image size. Keep this as the plan for a version that must work
without internet.

## 4. How to test it by hand

1. Start the API and the web app.
2. Open the page in Chrome or Edge. Allow the microphone when the browser asks.
3. Press "Speak instead". The label changes to "Stop listening".
4. Speak one sentence, for example: "I am 17 and I study in class 11."
5. The words appear in the box. When speech ends, the check runs by itself.
6. Press "Stop listening" to finish early.

If the browser blocks the microphone, the page shows the "microphone access was not allowed"
message. Check the site permissions in the browser settings.
