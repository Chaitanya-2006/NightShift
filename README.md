# FixMate · Team NightShift

FixMate is a voice-first home repair assistant built for the Scaler × Wispr Flow Build for Bharat hackathon. It uses a local deterministic conversation engine to collect symptoms, surface a manufacturer-backed visual observation where available, and prepare a technician report.

## Start locally

Run either command from this directory. Each serves [http://localhost:3000](http://localhost:3000), so use one at a time.

```sh
node server.js
```

```sh
docker compose up --build
```

The Node server uses built-in Node modules. Docker uses official Alpine Nginx to serve the same static files. The app requires no package installation, build, login, API key, or environment configuration. Stop the Node server with Ctrl+C or stop Compose with `docker compose down`.

## Try the hackathon demo

1. Select **Try an Example** on Home. The example symptom and session are marked synthetic.
2. Open **Appliance Details**, review the prefilled Samsung model, and confirm. Enter `5C` there or in the conversation. Alternatively, open **Image Recognition**, choose a photo of the code, read the text, and explicitly confirm it.
3. Review the sourced visual drain-hose observation and record a result. Open the technician report to see the recorded result.
4. To see the safety lock block a pending check, start a fresh example and enter **I can smell burning** before recording the check. Send the reply or press a check action while the text is in the reply field. The check is suspended immediately.
5. Save the session, open **Repair History**, and resume it. The warning is recorded in both the session and the technician report.

## Voice and languages

**Describe with Wispr Flow** focuses an ordinary editable field. With the external Flow app installed, hold **Ctrl + Win** or your configured shortcut on Windows, speak, and release. On Android, use the installed **Flow Bubble**. On iPhone, use the **Flow keyboard**. Review the resulting text before sending. The same method works in replies, model and error-code fields, and report corrections. [Wispr Flow Help Center](https://docs.wisprflow.ai/articles/2772472373-what-is-flow)

English, Hindi and Marathi are available in the language menu. The rules recognize common phrases in these languages and some mixed or transliterated input. Original descriptions remain as entered. The separate browser microphone uses the browser's speech recognition service, where supported. Playback uses an available browser voice in the selected language. Settings includes optional automatic diagnosis playback.

## Manufacturer sources and coverage

The Samsung `WW70FG4S02AXTL` washer has limited verified visual guidance. Other washing machines, refrigerators, fans and water purifiers can use symptom collection, safety checks and reports. Code meanings are only available where verified for the supported model.

- [Samsung India model support and Manuals & Downloads](https://www.samsung.com/in/support/model/WW70FG4S02AXTL/)
- **Troubleshooting**, printed pages 51, 54 and 55 on the second PDF sheet. Page 51 covers the drain hose, a flat and stable surface for spin issues, and Ub. Page 54 covers the door and the 4C, 4C2, 5C, dC and OC codes. Page 55 covers the drain-hose outlet for LC and LC1. Checks are limited to observation with the washer already off. [Samsung User Manual, DC68-04378C-01.pdf](https://downloadcenter.samsung.com/content/UM/202603/20260327123047294/DC68-04378C-01.pdf#page=2)
- The separate Samsung India article supports visual checks for inlet-hose bends and the alternate 4E and 5E codes. [Samsung India article on 4C and 5C](https://www.samsung.com/in/support/home-appliances/how-to-resolve-4e-or-5e-codes-on-your-samsung-washing-machine/)

## Reports, estimates, and privacy

- **Technician Report** includes the original symptom, observations, codes, attempted checks, safety warnings, open questions, purchase and warranty information, and sources. Apply corrections before copying, sharing, or choosing **Print / Save PDF**. Use the browser's Save as PDF destination.
- **Repair Estimate** totals quantity × INR unit price plus labor for each line. Enter actual quotes and verify taxes, part numbers, and any warranty terms directly with the provider.
- Saved sessions, quotes, language, and appearance are stored in this browser's local storage. The active unsaved session is held in memory. Clearing browser data removes saved records.
- OCR loads Tesseract.js 6.0.1 and its runtime resources only when requested. The selected image is processed in the browser and excluded from saved sessions. Labels and displays can be entered manually if OCR fails. [Tesseract.js](https://github.com/naptha/tesseract.js)
- Optional dictation services may process audio under their own policies. FixMate has no server-side storage. Browser share hands the report to the destination selected by the user.

## Safety and limits

FixMate uses phrase matching and deterministic rules, so context and hazards can be missed. An active hazard locks troubleshooting for that session. A possible hazard pauses checks pending clarification. If a hazard is present, stop using the appliance, keep away, and seek appropriate emergency or qualified professional assistance. Use the report to document what happened and arrange follow-up.

## Verification

```sh
node --test tests/engine.test.mjs
```

GitHub Actions runs the engine tests, builds and starts Docker Compose, and checks that Nginx serves the FixMate home screen and application module.
