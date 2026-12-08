# Hierarchical 3D Space Shuttle (WebGL)

A computer graphics course project: a 3D space shuttle built from cubes, drawn with WebGL.

## What it shows
- **Hierarchical model:** each part is a transformed cube. A matrix stack (`pushMatrix` / `popMatrix`) lets the wings and rudder move with the body.
- **Transforms:** helper for scale, rotate and translate (`applySRT`).
- **Shaders:** a vertex shader and a fragment shader written in GLSL (`vertex.glsl`, `fragment.glsl`).
- **Controls:** sliders for shuttle rotation (X and Y), left and right wing flap and rudder, plus an animation loop that moves them automatically.

## Run
The shaders are loaded with `fetch`, so open the folder through a local web server rather than double-clicking `index.html`:
```bash
python -m http.server 8000
```
Then open http://localhost:8000 in a browser.

## Files
- `index.html`: page and sliders
- `main.js`: WebGL setup, matrix stack, drawing and animation
- `vertex.glsl`, `fragment.glsl`: shaders

## Notes
Course project made for learning. It has no lighting or textures yet; adding lighting is the next thing I want to learn.
