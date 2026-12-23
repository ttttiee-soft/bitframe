[![Bitframe — Video / Dithering](images/banner.png)](https://ttttiee-soft.github.io/bitframe/)

**[Open Bitframe in your browser](https://ttttiee-soft.github.io/bitframe/)**

Bitframe is a completely free browser editor built for **video dithering and pixelation**. Open a clip, preview the effect in motion, and export an MP4 or a sequence of frames. You can also process still images. No account or installation required.

**All processing is local.** Bitframe processes and exports your media in the browser, on your device. Your source files are not uploaded to a server.

![A five-second video in Bitframe switching from the original to Mask and then Color](images/demo.gif)

![The same video frame in three versions — original marble bust, Mask with the original red and blue light, and eight-color dithering](images/modes.png)

## Mask mode

Bitframe began with **Mask**, a way to give video a bold graphic texture while keeping the colors of the footage. Watch the red and blue light on the marble as the camera moves closer. Each frame keeps those colors beneath a shifting pattern of black cells.

The brightness of each cell and the dithering method determine where black appears. The other cells keep their original colors or use a palette you choose. This lets you change the colors independently of the pattern.

To try the same settings, open your own clip and select **Mask → Atkinson**. Set **Cells across** to **180** and **Threshold** to **90**. Leave **B&W** off. Try moving the threshold as the clip plays to see how much color comes through.

## Color dithering

**Color** builds each frame from a limited palette without adding a separate black mask. Neighboring colors create the impression of shades in between. In the demo, eight colors are enough to suggest the soft transitions across the cheek.

At **0%** dithering intensity, each cell takes the nearest palette color. At **100%**, the full pattern is visible. Use **Entire video** to build one palette from sampled frames and keep it consistent throughout the clip. Use **Each frame** to adapt the palette as the footage changes. You can replace individual colors in either mode.

<details>
<summary>View a full-size screenshot of Mask mode</summary>

![Bitframe previewing a video with Atkinson dithering and the original colors](images/editor.png)

</details>

## Other features

- **Pixelate only** creates solid blocks of color without dithering.
- **Palettes** let you sample colors from footage, replace individual shades, and save the result.
- **Effects** include blur, posterization, and gradient mapping. Save presets and palettes as files to use them on another device.
- **Preview** lets you compare the result with the original and scrub through the timeline.

## Export

| Output | Format |
| --- | --- |
| Video | MP4 without audio |
| Frame sequence | Individual PNG or SVG files in a folder you choose |
| Single frame or still image | PNG or SVG |

**Mask SVG** saves the underlying black-and-white pattern as separate compound paths, even when the preview is in color. Choose **PNG** to preserve the colors of the Mask preview.

Export options depend on your browser and device. Frame sequences require a browser that supports folder selection.

<details>
<summary>Project files, local setup, and checks</summary>

- [web/](web/) contains the editor and [third-party licenses](web/licenses.html). Only the contents of this folder are published to GitHub Pages.
- [checks/](checks/) contains algorithm, preview, browser, and performance checks.
- [pages.yml](.github/workflows/pages.yml) handles manual deployment. In GitHub Actions, select **Deploy Bitframe to Pages** and then **Run workflow**.

To run Bitframe locally, run `python -m http.server 8000 --bind 127.0.0.1 --directory web` from the repository root and open [127.0.0.1:8000](http://127.0.0.1:8000/). No build step is required.

Run the basic checks with Node.js.

```sh
node checks/dither.cjs
node checks/color.cjs
node checks/preview.cjs
```

The separate browser check, `node checks/browser.cjs`, requires a compatible browser.

</details>
