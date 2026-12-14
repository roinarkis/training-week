// Exercise demo clips: exercise slug (see slug() in plan.js) -> video files. Add a file to videos/ and a line here.
import { slug } from './plan.js';

export const DEMOS = {
  'back-to-rig-red-band-protraction': ['videos/back-to-rig-red-band-protraction.mp4'],
  'side-standing-red-band-abd-hold': ['videos/side-standing-red-band-abd-hold.mp4'],
  'side-standing-red-band-protraction-hold': ['videos/side-standing-red-band-protraction-hold.mp4'],
  'side-standing-red-band-abd-eccentric': ['videos/side-standing-red-band-abd-eccentric.mp4'],
  'standing-kb-trap-stretch': ['videos/standing-kb-trap-stretch-1.mp4', 'videos/standing-kb-trap-stretch-2.mp4'],
  'lacrosse-ball-trap-release': ['videos/lacrosse-ball-trap-release-1.mp4', 'videos/lacrosse-ball-trap-release-2.mp4'],
  'full-kneeling-purple-band-scap-depression': ['videos/full-kneeling-purple-band-scap-depression.mp4'],
  'standing-close-black-band-lateral-open': ['videos/standing-close-black-band-lateral-open.mp4'],
  'standing-close-black-band-lateral-iso-taps': ['videos/standing-close-black-band-lateral-iso-taps.mp4'],
  'hip-flexor-stretch': ['videos/hip-flexor-stretch.svg'],
  'hamstring-stretch': ['videos/hamstring-stretch.svg'],
  'kneeling-lunge-stretch': ['videos/kneeling-lunge-stretch.svg'],
  '90-90-hip-stretch': ['videos/90-90-hip-stretch.svg'],
  'hip-adductor-stretch': ['videos/hip-adductor-stretch.svg'],
  'wall-sit-heel-raise': ['videos/wall-sit-heel-raise.mp4'],
  'sl-glute-bridge-hold': ['videos/sl-glute-bridge-1.mp4', 'videos/sl-glute-bridge-2.mp4'],
  'sl-glute-bridge': ['videos/sl-glute-bridge-2.mp4', 'videos/sl-glute-bridge-1.mp4'],
  'seated-close-band-knee-ext-hold': ['videos/seated-close-band-knee-ext-1.mp4', 'videos/seated-close-band-knee-ext-2.mp4'],
  'seated-close-band-knee-ext': ['videos/seated-close-band-knee-ext-2.mp4', 'videos/seated-close-band-knee-ext-1.mp4'],
  'prone-banded-knee-flex-hold': ['videos/prone-banded-knee-flex.mp4', 'videos/prone-banded-knee-flex-2.mp4'],
  'prone-banded-knee-flex': ['videos/prone-banded-knee-flex.mp4', 'videos/prone-banded-knee-flex-2.mp4'],
  'band-sl-lateral-step-down': ['videos/band-sl-lateral-step-down.mp4'],
  'band-sl-front-step-down': ['videos/band-sl-front-step-down.mp4'],
  '60cm-close-band-squat': ['videos/60cm-close-band-squat.mp4'],
  '60cm-close-band-squat-hold': ['videos/60cm-close-band-squat-hold.mp4'],
  'wall-spiderman': ['videos/wall-spiderman.mp4'],
  'box-12-scap-pull-up': ['videos/box-12-scap-pull-up.mp4'],
};

export const demoKey = name => { const k = slug(name); return DEMOS[k] ? k : null; };
