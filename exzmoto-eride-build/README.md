# EXZMOTO E Ride build — 3D studio ad

21 s vertical (1080×1920) ad in the style of a 3D product-render reel: a small-scale E Ride Pro SS
with an Ultra Bee front brake (EXZMOTO bracket + rotor guard + caliper), an EBMX X-9000 V3
controller, and titanium hardware, shot in a dark studio with blue neon bars.

- `split/` — the MakerWorld "E RIDE PRO SS Electric Dirt Bike" print-kit STLs (model 2254895), split one piece per file.
  The kit ships with every part flat on the print bed; `bike.js` assembles them into riding position.
- `bike.js` — assembly + the parts built in code (caliper, EBMX controller, levers, shock, footpegs, titanium bolts).
- `ad.html` — studio, camera moves, depth of field, bloom, text overlays; `render(t)` draws one frame.
- `debug.html` + `dbgshot.js` — side/front/top/3-4 check render of the assembly.
- Render: `node render.js <outDir> <shard> <nShards> 30 21` (run 4 shards in parallel), then
  `ffmpeg -framerate 30 -i <outDir>/f%04d.jpg -i audio.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -shortest out.mp4`.

Fit notes: the assembly is placed by hand from the STL geometry (24.9° head-tube rake, axle heights matched so both
tyres sit on the floor). The front brake hangs outboard of the left fork leg so the Ultra Bee kit is visible.
