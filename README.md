# नाडी (nadi)

<img src="docs/screenshot.png" alt="Home screen: the morning pill ticked in green, a BP reading of १३०/८५ under it, and the button to send the week to Anju" width="300"> <img src="docs/keypad.png" alt="Giant number pad for typing a blood pressure reading" width="300"> <img src="docs/daily.png" alt="The small 'आज औषधि खाएँ' card with the time each pill was taken" width="300"> <img src="docs/send.png" alt="The weekly card ready to send on Viber" width="300">

**Who it's for:** an elder with high BP and diabetes who keeps her readings on paper scraps, and the son or daughter abroad who asks "औषधि खानुभयो?" on Viber every day.

हजुरआमाको प्रेसर, सुगर र औषधिको डायरी — विदेशको छोराछोरीलाई एकै थिचाइमा।

## The daily loop

1. Open the app. It shows the medicines due **now** (बिहान / दिउँसो / बेलुका), each one as a big card with a photo of her own strip.
2. Take the pill, tap the card. It turns green and shows the time. A tap by mistake can be undone. An untaken morning pill stays on screen after 11:00; nothing counts as missed until the day ends at 04:00.
3. When the day's last pill is ticked, a green button appears: **अन्जुलाई 'आज औषधि खाएँ' भनिदिनुहोस्**. One tap sends a small card with the times to Viber.
4. If she checked her pressure, tap **प्रेसर लेख्नुहोस्** and type the numbers on the giant keypad, in the same digits her meter shows (152/96). Same for sugar.
5. Once a week, tap **अन्जुलाई पठाउनुहोस्**. A tidy picture card (medicines 13/14, BP, sugar) opens in Viber or WhatsApp. If sharing is blocked, the same text is on the screen with a Copy button.
6. Before a check-up, open **पठाउने → प्रिन्ट / PDF**: one A4 page covering up to 30 days, with Bikram Sambat dates, ticks, and every reading marked with its time of day.

Family sets it up once under **परिवार**: medicines (photo, dose, times, tablets at home), the ranges the doctor wrote down, names, and a backup.

Not included, on purpose: alarms and push reminders. They are unreliable for web apps on cheap Android phones, so nadi does not promise them. The home screen shows what is due now, and the family's daily Viber call is the reminder.

The app gives no medical advice and ships no thresholds. A reading outside the doctor's range, as the family entered it, gets a plain ◆ mark and "डाक्टरलाई देखाउनुहोस्". Every screen and message says: *यो डायरी मात्र हो, डाक्टरको सल्लाह होइन.*

## Install it on the phone

1. Open the app link in **Chrome** on the Android phone.
2. Tap the **⋮** menu → **Add to Home screen** (or **Install app**).
3. A नाडी icon appears on the home screen. After the first open it works without internet.

## How it works

- Vite + Preact + TypeScript PWA; a service worker caches every file, including the Devanagari font, so it opens offline.
- Data lives in IndexedDB on the phone (with an in-memory fallback if the browser refuses).
- Dates are converted with `nepali-date-converter` 3.4.2; numbers are shown in Devanagari digits with lakh grouping.
- The weekly card is drawn on a canvas and shared as a PNG through the phone's share sheet.
- Backup is a JSON file (photos included) or a short lz-string code (no photos) with a QR when it is small enough.

## Privacy

Everything stays on the phone. There is no account, no server, and no analytics. Nothing leaves the phone unless she or the family presses Send or makes a backup.

## Develop

```sh
npm ci
npm test            # vitest: BS dates, number format, medicine maths, ranges, summary, backup, i18n, contrast
npm run build
npm run preview     # http://localhost:4184
npm run smoke       # puppeteer + system Chrome at 390x844, needs a build first
SMOKE_VIEWPORT=360x640 npm run smoke   # same loop on a small phone
```

MIT licence.
