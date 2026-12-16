# StayOn — home power simulator

See what stays on when NEPA goes off, what trips, and why.

**Live: https://stayon.oluwadamilare.dev**

![StayOn on a phone: the questions, the plan, the running view and the house drawing](screenshot.png)

StayOn models a Nigerian home with NEPA, a generator, solar panels, an inverter and a battery. Switch appliances and supplies on and off, move the clock, and watch the power flow, the battery countdown, a 24-hour forecast and running costs.

## Run it

Open `index.html` in a browser, or copy the folder to any web host. It is plain static files: no build step, no server code, and it can be deployed from a private or public repository.

## Files

| File | What it is |
|---|---|
| `index.html` | Page, styles and the house drawing |
| `engine.js` | The simulation model. Pure JavaScript, no DOM |
| `try.js` | The Try it screen: the house, the battery ring and the big switches |
| `app.js` | Drawing, status, switches, appliances, situations |
| `settings.js` | Settings and assumptions, with provenance tags and resets |
| `forecast.js` | 24-hour forecast, costs and suggestions |
| `wizard.js` | Guided start, system recommendation and cost against petrol |
| `feedback.js` | Thumbs up or down and a note, sent to you |
| `analytics.js` | Optional visit counting, off until a code is set in `config.js` |
| `config.js` | The one file to edit: where feedback goes, and an optional credit line |
| `how-much-solar-do-i-need/` | A plain guide to sizing solar for a Nigerian home, written for search engines and people |
| `robots.txt`, `sitemap.xml` | Tell search engines and AI search tools what to read |
| `og-image.png`, `favicon.svg`, `apple-touch-icon.png` | Link preview picture and icons |
| `screenshot.png` | The picture at the top of this README. Not used by the site |
| `run-tests.js` | Runs the scenario test suite in Node |

## Feedback to your email

A static site cannot send email by itself, so `config.js` points the feedback box at a form-to-email service.

1. Sign up with a service that accepts a JSON POST and forwards it to your inbox (Web3Forms and Formspree are two).
2. Put its address in `feedback.endpoint`. If it needs an access key, add it under `feedback.fields`, for example `{access_key:'...'}`. These keys are meant to be public.
3. Or skip the service and set `feedback.email`: the visitor's own email app then opens with the message ready.

Until one of these is set, the box says feedback is not connected.

## Counting visits

Sign up at goatcounter.com, pick a code, and put it in `config.js` under `analytics.goatcounter`. Visits then show on yourcode.goatcounter.com, along with three events: `plan-made`, `feedback-helped` and `feedback-not-helped`. No cookies are used. Nothing is counted on a local copy or while the code is empty.

## Tests

```
node run-tests.js
```

Twelve fixed scenarios and five hand-formula checks run through the engine. Each one also checks, at every step, that energy in equals energy out plus what the battery stored, that no flow or total goes negative, and that the battery stays between empty and full. The same suite runs in the page under "Engine self-check".

## What it is not

A planning model, not a wiring design. Every default is an estimate or a reseller-listed figure; nothing is manufacturer-verified. Wiring, changeovers, protection and earthing are work for a qualified electrician.
