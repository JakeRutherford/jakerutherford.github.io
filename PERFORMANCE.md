# Folded Paper performance

The site runs directly from GitHub Pages. After editing the renderer or its imports,
run `npm run build` and commit `folded-paper/runtime.js` with the source. Both the
worker and the in-page fallback use that file. `npm test` checks for a stale bundle
before running the scene and layout tests.

## Targets

Test an unobstructed, hardware-accelerated browser on a 60 Hz or faster machine.
Use WebKit at 390 × 844 and 1920 × 860, plus Chrome at 1280 × 720.

- Deliver the first surface and cave entrance together and start movement within
  one second on localhost. Check robot positions in the first 12 frames and allow
  no gap of 100 ms or longer once the robots start moving.
  Report startup on the live site separately because it includes network time.
- Deliver at least 50 frames per second during a 1,200 px descent over 2.2 seconds.
  Keep the 95th percentile of gaps between delivered frames below 35 ms.
- Average 27–32 frames per second during unassisted animation.
- Restore the smaller cave buffer after returning to the lake.
- Stop submitting frames while hidden, request release of working buffers after
  five seconds and resume on return.
- Sustain ten complete trips down and back in ten minutes in phone-sized
  WebKit. Require a single worker, at most one render in flight, full viewport
  coverage and the original entrance buffer after every trip.

## Reproduce

Install Node.js 22 or later and Google Chrome. From the checkout, run the following
commands, then leave the local server running.

```sh
npm ci
npx playwright install webkit
npm test
python3 -m http.server 4174 --bind 127.0.0.1
```

In another shell, run each benchmark on its own.

```sh
npm run perf
npm run perf -- https://jakerutherford.github.io/
npm run stability
npm run gpu
```

The benchmark counts completed renders delivered by the worker to the page.
It simulates a visibility change and checks for rendering errors. It cannot measure
physical display presentation, battery drain or thermal throttling. A phone-sized
WebKit viewport still runs on desktop hardware. Check the address bar collapsing
and expanding on iOS Safari when testing on a device.

## Graphics comparisons

To compare against the previous version, serve an export of commit
`c672458` on a second port. Pass the original first and the candidate second.

```sh
npm run gpu -- http://127.0.0.1:4176/ http://127.0.0.1:4174/
```

This test replays the same simulation in Chrome and times batches of 24
frames using `EXT_disjoint_timer_query_webgl2`. It measures the surface and
the library separately. The first batch warms the renderer. The test reports
the median of the remaining valid batches, alternating the order of the two
versions. Results depend on the GPU, its current clock speed and other work
on the device. They do not directly measure power consumption.

The following estimates cover the transition at 580 CSS pixels of scroll,
when the surface and full cave targets are both active.

| Viewport | Previous WebGL allocations | Updated WebGL allocations |
| --- | ---: | ---: |
| 390 × 844 at 3× | 137 MiB | 93 MiB |
| 1280 × 720 at 2× | 316 MiB | 205 MiB |
| 1920 × 860 at 2× | 316 MiB | 248 MiB |

The estimates sum live vertex and index buffers, textures and renderbuffers
from a diagnostic run. Each texture or renderbuffer uses its requested
dimensions, format and sample count. They exclude browser compositing,
driver overhead and JavaScript memory. The wide surface retains four edge
samples when the drawing buffer is below 1.3 pixels per CSS pixel. Denser
surfaces and the underground view use two samples.
