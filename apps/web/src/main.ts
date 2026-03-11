// 90s Match — Telegram Mini App entry point
// Boot sequence:
//   1. Init Telegram SDK
//   2. Expand viewport, set theme
//   3. Auth via backend (initDataRaw → JWT)
//   4. Launch Phaser

import { bootstrap } from './app/bootstrap/bootstrap';

bootstrap().catch((err: unknown) => {
  console.error('[90s Match] Fatal bootstrap error:', err);
});
