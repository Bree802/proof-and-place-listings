# Proof And Place Listings

Build a mobile-first website "listing capture" test with Supabase.

Screen: "Add listing" form with fields: title, type (house/shop), rent in KSh, phone number.

Proof capture (most important):

- Do NOT use a file input or gallery upload. Use a live in-page camera with getUserMedia (rear camera) and a "Take photo" button.

- On capture, request geolocation. Block submission if GPS is denied or accuracy is worse than 50 m.

- Draw latitude, longitude, date and time as text on the photo using canvas.

- Show a random 4-digit code on screen before capture, and stamp it on the video too.

- Save the photo to Supabase Storage. Save the coordinates, accuracy and a server-side timestamp in the database.

Also show a simple list page of saved listings with their stamped videos.

Use HTTPS-safe code, handle permission errors with clear messages, and keep the design simple.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://proof-and-place-listings.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ee075aa0-e958-4e9d-9b14-9c4b3f3b2db0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
