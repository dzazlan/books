# CoverCraft
A local-first browser design studio for physical school book covers and name tags.
## Launch
Open `dist/index.html` or serve `dist` with `python3 -m http.server 8000 --directory dist`.
For GitHub Pages, push to main, then set Settings → Pages → Source to GitHub Actions. The included workflow tests geometry and deploys the static files.
## Features
- A-series, B-series, US sizes, and custom measurements. Independent spine, flap, bleed, and printer margin controls.
- Auto paper recommendation with portrait/landscape fit; A5 + 5 mm spine + 20 mm folding allowance = 341 × 250 mm trim, 347 × 256 mm with 3 mm bleed.
- Editable layered text, image, shape and background designs. Upload custom font files and use Unicode text, including right-to-left scripts with a compatible font.
- Live 3D book view and print sheet with fold and cut guides; duplicate, reorder, undo/redo and keyboard nudging.
- Name tag repeats on physical paper, multi-page PDF, image and editable project export.
- Local image background removal by edge-connected color matching (best on solid backgrounds; not AI segmentation). Imported images may be downsampled for device memory.
- Projects autosave in browser storage; download project files for backup or moving between devices.
## Printing
Print PDFs using Actual Size / 100% scaling. Verify physical measurements with a ruler before trimming or wrapping. Fold slots are calculated for a rectangular wrap; corner relief cuts are optional. Large sheets may be exported below 300 DPI to limit memory. The app does not communicate with a printer or guarantee printer paper handling.
## Tests
`node tests/geometry.test.cjs`

## Version 1.1
- Ten school subject presets; select one to insert/update the subject text while retaining the design. Embedded Noto Sans Thaana and Noto Sans Arabic fonts are OFL-licensed.
- Campap F5 (160 × 210 mm) and 150 × 210 / 165 × 210 notebook presets. Measure actual monitor-book dimensions and spine.
- Right-bound cover support for RTL books, manual portrait/landscape paper override, and expanded exact print settings and paper clearance guidance.

## Version 1.2.0
- Drag eight direct resize handles for layers, including images with optional aspect-ratio lock. Exact width and height in millimetres.
- Images initially fit their native aspect ratio; rotated layer resizing anchors the opposite side.
- Front, back, spine and full-wrap editing views; exports still use complete book geometry.
- Mobile canvas-first layout with collapsible tool drawers, selection toolbar, undo/redo, and quick image upload; desktop focus mode.
- Tests cover rotated resizing, aspect ratio, hit targets, and pointer-to-design coordinate transforms.

## v1.3.0 — watercolor cover studio

- New Watercolor sky template with editable torn-paper shape, school/student/class/ID/subject text and continuous full-wrap watercolor art. All text is placeholder text, not actual student information.
- Upload a full-wrap background, configure zoom and horizontal/vertical position, or convert an existing image to the background. The background extends across the full print geometry including flaps and bleed.
- Add torn paper anywhere, adjust its edge roughness and color, and control letter and line spacing. Letter spacing is intentionally disabled for connected Arabic and Thaana to preserve script shaping.
- Existing projects, print sizes, cut/fold guides, and 3D views remain compatible.

## v1.4.0 — clean print export

- The print PDF defaults to short, subtle gray edge marks strictly outside the trim, preferably outside the bleed. No full cut lines or interior spine/fold lines are printed. Marks are omitted where clearance is too tight.
- Choose **No marks** for pure artwork on the measured print sheet. PNG exports are always clean.
- The Cut & fold view and a separately named reference PDF retain the full colored guide lines and labels. Use them for folding and trimming, not as the finished cover.

## v1.5.0 — lock layers and export subject sets
- Lock/unlock any element using the selection toolbar, Properties, or Layers. **Lock artwork** locks every non-subject layer; **Unlock all** restores editing. Lock flags persist in the project. Locked linked data still updates when a subject or student detail changes.
- Select a text layer and click **Use as subject field** to bind it (templates already include a linked title). Select a subject to preview it, or choose **Export subject set** and download a multi-page PDF with all ten preset subjects or a subset. Additional custom subjects are supported. Name tags retain their per-subject quantity.
- Subject titles default to Times New Roman for Latin script and Faruma for Thaana/Arabic script. Faruma is requested from the fonts.mv web-font service (or from a local installation/upload); if unavailable, embedded Noto scripts render as a fallback. Times New Roman uses the device font with a serif fallback. Upload Faruma from the export dialog for offline use. No proprietary font files are bundled.
- English-script subjects are left-bound (front on the right), and Dhivehi/Arabic subjects are right-bound (front on the left). Front/back layers follow the binding; uploaded full-wrap backgrounds swap equal-width sides, preserving the spine without reflecting the artwork. Full-wrap layers remain sheet-anchored. Subject titles auto-fit their existing text box. Master project is not altered by batch export.

## v1.5.1 — complete right-bound print artwork
- Full-wrap image layers, including pictures enlarged across both covers while attached to Front or Back, retain their original artwork coordinates and switch physical panels without clipping or mirroring.
- Panel, spine, and outer flap/bleed strips are mapped separately, so the front art aligns to the left front panel of a right-bound book. Full-wrap backgrounds use the same mapping.
- Existing projects saved in the previously cropped RTL state are recovered when the original binding can be inferred. Swapped spread layers can be moved/resized in their original binding; other elements remain editable as usual.
- Added a pixel-level regression for the oversized-front-image case and the full-wrap case.

## v1.5.2 — RTL full artwork reflection and subject typography
- Right-bound exports horizontally reflect the entire authored artwork, including imported backgrounds, images and shapes. A single reflection preserves the continuous image across panels, spine and outer flaps. Editable text moves with its panel and remains readable (text baked into an uploaded picture is part of that reflected image).
- Mirrored artwork has working selection and resize handles mapped back to its authored coordinates.
- Subject titles use measured glyph ink bounds, alphabetic baseline, proportional auto-fit and no clipping to protect Faruma's vowel marks. Tests cover shallow boxes, overhanging glyphs, full-width reflection and unchanged print geometry.

## v2.0.0 — canvas-first editor and visual school notebook picker
- Responsive editor with a larger full-wrap canvas, on-demand properties/print details, compact setup groups, layer thumbnails, and a mobile editing panel that leaves the preview visible.
- Browse the 16 school books from the [Chandelier Writing Books collection](https://chandelier.mv/collections/educational-books) by photo or search. Product photographs are displayed as remote reference images, never added to the cover or print.
- A5/A4 hardcover titles prefill the nominal format; other titles require measured dimensions or an explicitly chosen standard format. Measure the closed book and spine before applying. The paper preview automatically includes bleed, folds and printer margins.
- Preserves full-wrap, name tags, RTL subject reflow, font and image uploads, background removal, individual lock controls, batch exports, 3D and fold reference.

## v3.0.0 — complete studio redesign
- New dark editing stage, vertically arranged tools, single contextual panel and large mobile touch controls. Phones start with the front cover enlarged; switch instantly to full wrap, back, or spine.
- One-tap standard book and label size cards with automatic paper fit. Removed the Chandelier photo picker because its product listings don't establish measurements. Standard dimensions are nominal; spine, flap, and custom measurements remain optional settings.
- Live text field list; select text or double-tap it to edit in the contextual panel, adjust font, color, size, alignment, and advanced typography.
- Direct add-image and full-wrap background tools, image thumbnails, replace image while preserving its frame, resizing handles, background removal, and locking / arrangement.
- Existing projects, subject variants, RTL reflection, fonts, print marks, 3D and cut/fold views are retained.

## v3.1.0 — layer arrangement
- Layers are displayed from front to back. Select a layer to arrange it, use the four order controls, or drag its six-dot handle on desktop or mobile.
- Bring to front, bring forward, send backward and send to back are available in the layer panel and element properties; the selected-element toolbar opens Layers directly.
- Reordering updates canvas, 3D and exports using the same paint order. Undo/redo and saved projects retain the order. Locked elements cannot be dragged or reordered; the full-wrap background stays behind all elements.

## v3.2.0 — text effects
- Select any unlocked text element and open Text effects. Enable a drop shadow and adjust color, opacity, blur, and horizontal/vertical offset in millimetres.
- Choose Paper grain, Watercolor, Distressed ink, or Metallic sheen, with independent intensity and texture size. The effects reuse the text's existing color and font.
- Effects render with the full shaped text, including Dhivehi and Arabic titles, and are saved in projects and shared by preview, 3D, PNG, and subject-set PDF exports. Sliders preview changes immediately and support undo/redo. Use Reset effects to restore plain text.

## v4.0.0 — creative studio
- 17 original, editable book cover and name tag templates (12 new designs), with actual rendered previews, category/search filters, and locally saved favorites. Templates retain linked school/student/class/ID details and subject, while preserving the book's dimensions.
- The book and label setup defaults to centimetres. Switch between cm and mm without rounding the stored print geometry; print details, canvas dimensions and object sizing follow the selection. Twenty nominal book formats and seven label presets are available, plus custom dimensions. Measure the real notebook if the format is unknown.
- Photo frames: rectangle, rounded, ellipse and arch; upload directly to a frame or change an existing image. Fill/contain, zoom, horizontal/vertical crop focus, flip both axes, replace photo without losing placement, and reset crop.
- Align elements to a panel or full wrap, including rotated bounds; drag with smart edge and center snapping and temporary magenta guides. Snapping is optional and Alt bypasses snapping on desktop.
- New heading/body/label text style buttons, italic and underline; keep subject fonts and direction. Replace a chosen color across matching unlocked shapes and text. Existing shadows/textures, print marks, 3D preview and Arabic/Thaana exports are retained.
