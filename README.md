# Gym AI Assistant

A browser-based prototype for gym membership conversations in **Hindi, English and Hinglish**. Priya, the AI receptionist for the fictional Udaan Fitness club, helps members discuss renewals, compare plans and request follow-ups. Reception staff can review each conversation and decide what to do next.

**Try it locally with Node.js.** Interactive practice and simulation require no account, API key or package installation. Live voice is optional and uses your own Bolna account.

![Interactive conversation with a fictional member comparing the upfront and monthly costs of a quarterly gym plan](docs/call-studio.png)

## The problem

When a member says “Kal shaam 5 baje call kar lena,” reception needs a specific date, a time and a record of what was agreed. A request for a callback also leaves a separate question open. Did the member agree to a WhatsApp confirmation?

This prototype walks through that handoff. It asks for clarification, preserves the member’s words and keeps uncertain outcomes available for staff review.

## Quick start

Use **Node.js 24** and a recent desktop browser. The included Windows launcher is optional.

```sh
git clone https://github.com/muditjoshi-gif/gym-ai-assistant.git
cd gym-ai-assistant
node server.mjs
```

Open **[http://127.0.0.1:4178/](http://127.0.0.1:4178/)**. Keep the terminal running while you use the app. Press Ctrl+C to stop it. On Windows, you can also double-click `Start.cmd`.

### A one-minute demo

1. Choose **Simulation → Interested → Play simulation**. Watch both sides of the conversation or take over as the client.
2. Open **Reception → Review**. Compare the summary and saved responses with the transcript.
3. Switch to **Interactive** and select **Expiry reminder**. Confirm identity and availability, then ask “Annual plan pe discount milega?”
4. Reply “Kal shaam 5 baje.” Check the full date and time, confirm the request and decline WhatsApp.
5. Review the callback in **Reception**. The callback should remain available without a WhatsApp preview.

For a walkthrough of the other scenarios, open [Guide.html](Guide.html) locally in a browser.

## Features and status

| Mode | What you can try | How it works |
| --- | --- | --- |
| Interactive | Type, dictate where supported, or select a suggested response | Local conversation rules and optional browser speech |
| Simulation | Play a two-sided scenario, pause or take over | Sample client turns and local responses using available browser voices |
| Bolna voice | Check the microphone, speak, interrupt, mute and review live captions | Bolna Web Call SDK and a separately configured cloud agent |
| Reception | Review outcomes, client quotes, transcripts and requested times, then export CSV | Browser local storage with manual review for uncertain results |

- **11 scenarios** cover expiry, budget, beginner questions, trial visits, discounts, language changes and interruptions.
- **10 fictional profiles** demonstrate eligibility checks and contact restrictions.
- **Callback review** resolves common relative dates in India time and asks for explicit confirmation.
- **Consent handling** separates WhatsApp permission from the callback. A simulated staff confirmation can unlock a message preview.
- **Follow-up controls** handle wrong numbers, opt-outs, cancellations and payment claims.

## Environment setup

### Local modes

No environment variables are required. [`.env.example`](.env.example) documents the optional voice inputs. The server does not read a dotenv file. This version uses neither Groq nor Supabase.

### Optional live voice

1. Create a test agent in [Bolna](https://platform.bolna.ai/) using the [prompt and welcome message](Priya.txt). [agent.json](agent.json) contains the model and conversation settings for reference.
2. Configure a [public web widget key](https://www.bolna.ai/docs/developer-resources/sdks/web-widget). Allow the hostname `127.0.0.1` and the prompt variables `member_name` and `expiry_date`. Set conservative call and duration limits.
3. In **Bolna setup**, enter your own **Agent ID** (`BOLNA_AGENT_ID`) and **public widget key** (`BOLNA_PUBLIC_WIDGET_KEY`, beginning with `pk_`). Select **Use for this tab**. Reloading clears the in-memory connection.
4. Select **Bolna voice → Check mic**. Speak at normal volume and check the level meter. Start a web call only after checking your provider credits. The sound check detects input volume. The live transcript shows whether the service recognized your words.

Never enter a private API key in the browser. Live voice sends microphone audio and sample member details to Bolna and may consume credits. Browser dictation may use the browser vendor’s speech service.

## Architecture and tech stack

```text
Fictional profile → Eligibility check → Call studio
                                           ├─ Interactive / Simulation → Local rules
                                           └─ Live microphone → Bolna Web Call SDK
                                                        ↓
                                  Transcript → Outcome and client quotes
                                                        ↓
                               Reception review → Callback queue / CSV
```

| Component | Technology | Source |
| --- | --- | --- |
| Interface | HTML, CSS and JavaScript modules | [index.html](index.html), [app.mjs](app.mjs) |
| Local server | Node.js built-in HTTP and filesystem modules | [server.mjs](server.mjs) |
| Conversation logic | Turn handling, scenario responses, evidence extraction | [flow.mjs](flow.mjs), [coach.mjs](coach.mjs) |
| Audio | Web Audio, browser speech APIs and [Bolna SDK](https://www.bolna.ai/docs/developer-resources/sdks/web-call-api) | [voice.mjs](voice.mjs), [app.mjs](app.mjs) |
| Voice agent template | Sarvam Saaras v4 → GPT-5.4 mini → Sarvam Bulbul v4 Flash | [agent.json](agent.json) |
| Sample data | Fictional member profiles and relative expiry dates | [members.mjs](members.mjs) |

## Tests

Run both suites from the repository root.

```sh
node checks.mjs
node conversation-checks.mjs
```

The **90 local checks** cover identity, language changes, dates, corrections, consent, sample scenarios and transcript processing. They use no live provider credits.

## Prototype boundaries

- Live voice quality, latency and speech recognition depend on the configured agent, microphone and network. The local checks do not validate live audio.
- Local rules can miss unfamiliar wording. Check the original transcript before acting on a summary.
- Use fictional information only. Completed sessions stay in browser storage on this device. **Reception → Reset demo** clears the local demo history. Provider records and downloaded CSV files remain separate.
- This prototype does not dial phone numbers, send WhatsApp messages, verify payments or reserve real appointments. It has no shared production database or staff authentication.
- All plans, fees and gym facilities shown here are illustrative.
