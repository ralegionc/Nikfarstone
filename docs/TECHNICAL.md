# Nikfar Stone — website prototype: technical write-up

For a plain-language introduction, start with the [README](../README.md).

A static prototype for [nikfarstone.com](https://nikfarstone.com/) — cabinetry and
countertop stone fabrication in Saint-Laurent, Montréal.

## Running it

No build step. Serve the folder over HTTP (the pages load shared assets by
relative path, so `file://` will not work):

```bash
python -m http.server 8899
```

Then open <http://localhost:8899/>.

## Pages

| File | Section |
| --- | --- |
| `index.html` | Hero slideshow, brands, showroom |
| `materials.html` | The five stones we rack |
| `process.html` | Templating through install |
| `work.html` | Selected projects, reviews |
| `faq.html` | Common questions |
| `contact.html` | Visit, hours, enquiry form |

All six share `assets/site.css` and `assets/site.js`. Shared assets carry a
`?v=` cache-busting stamp that is re-written whenever they change.

## Notes

- Bilingual EN / FR, switched client-side from the header.
- Images ship as `.webp` with `.jpg` fallbacks, chosen at runtime.
- Photography is placeholder stock, to be replaced with real job photos.
