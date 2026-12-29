# A website for a stone workshop

This is a prototype for Nikfar Stone, a company in Montréal that makes kitchens and countertops from stone. You can look at the materials, see how a countertop is made, and find the contact details, in English and in French.

It's also a good example of something people sometimes forget: **you can build a complete website without any framework.** It's only HTML, CSS and a bit of JavaScript.

## The three building blocks

- **HTML** says what's there: a heading, a picture, a button.
- **CSS** says what it looks like: colours, fonts, spacing.
- **JavaScript** makes it move: the slideshow, the menu, the change of language.

Each page is an HTML file of its own. They all share one CSS file and one JavaScript file. So if I change the colour of a button, it changes everywhere.

## A few things worth looking at

**Two languages without loading again.** Both texts are already on the page. The button in the header only decides which one you see.

**Smaller pictures.** Stone has to look good, so there are many photos. They're stored as WebP, which is much smaller than JPG. For old browsers that don't know it, there's a JPG as well, and the script picks the right one.

**Outsmarting the browser's memory.** Your browser saves files so it doesn't have to load them again. That's good, until I change something and you still see the old version. So the address ends in a number, like `site.css?v=12`. When the number changes, the browser thinks it's a new file and loads it.

## Try it yourself

You need Python, but only as a tiny web server:

```bash
git clone https://github.com/ralegionc/Nikfarstone
cd Nikfarstone
python -m http.server 8899
```

Then open http://localhost:8899. A double click on the file isn't enough, because the pages load shared files.

## What it isn't

- **It's a prototype,** not the company's official website. That one is at [nikfarstone.com](https://nikfarstone.com/).
- **The photos are placeholders,** to be replaced with real work.
- **There's no server behind it.** It only consists of pages.

## Finding your way around the code

| File | What it shows |
|---|---|
| `index.html` | The start page with the slideshow |
| `materials.html` | The kinds of stone |
| `process.html` | From measuring to installing |
| `projects.html` | Finished projects |
| `faq.html` | Common questions |
| `contact.html` | Address, opening hours and a form |
| `assets/site.css` | The look of all pages |
| `assets/site.js` | Everything that moves |

Start with `index.html` in one window and the page in another. Change a word, reload, and see what happens.

## Want the details?

The [technical write-up](docs/TECHNICAL.md) is a short list of the pages and technical notes.
