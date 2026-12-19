# Diggsfield

A team workspace for creating video, images, and voice with AI.

**Live site:** [web-production-b7a8915a.up.railway.app](https://web-production-b7a8915a.up.railway.app/)

![Diggsfield Explore page](docs/screenshots/explore.png)

## Features

- **Video:** Generate clips from prompts with Seedance Fast, Grok Imagine Lite, or HappyWan.
- **Image to video:** Animate an uploaded PNG.
- **Motion transfer:** Upload an MP4 and use its movement and camera path to guide a new scene.
- **Images and voice:** Generate still images with Recraft or FLUX, and speech with OpenAI TTS.
- **Teams:** Clerk organizations, a shared credit balance, and a Team subscription plan. Generation costs are estimated before submission and recorded in a Postgres ledger.
- **Durable creations:** Trigger.dev runs generation tasks; Railway Postgres stores creation history and Railway object storage holds source and output files.

| Video | Image to video |
| --- | --- |
| ![Video creation screen](docs/screenshots/video.png) | ![Image to video screen](docs/screenshots/image-to-video.png) |
| Motion transfer | Image generation |
| ![Motion transfer screen](docs/screenshots/motion.png) | ![Image creation screen](docs/screenshots/image.png) |
| Voice generation | |
| ![Voice creation screen](docs/screenshots/voice.png) | |

## Run locally

Install dependencies with `npm install`, configure `.env.local`, then run `npm run dev` and `npx trigger.dev@latest dev` in separate terminals. The local app uses the same Railway Postgres database and object storage as the deployed site.

Required environment variables: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `AI_GATEWAY_API_KEY`, `TRIGGER_SECRET_KEY`, `DATABASE_URL`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`. Keep keys in `.env.local`, which is gitignored. The Trigger.dev deployment also needs the database, storage, and AI Gateway variables.

The live site currently uses a **Clerk development instance** for authentication and test billing. A production Clerk instance is needed before accepting real team payments.
