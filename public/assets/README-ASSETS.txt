ASSETS GUIDE
============

Everything in this folder is served from the site root, so /public/assets/portrait-1.png
becomes /assets/portrait-1.png in the browser.

PORTRAITS
---------

1. /public/assets/portrait-1.png
   Use the transparent PNG cutout of the desk photo (original photo: https://photos.app.goo.gl/D2Jzb1ZWGwCqB5i29)
   Used on the Home hero, inside the Halftone Reveal with the monochrome-to-color spotlight.

2. /public/assets/portrait-2.png
   Use the transparent PNG cutout of the close-up (original photo: https://photos.app.goo.gl/8Nqf8mxT1puVB5YN9)
   Used on the About page, inside the Dither Veil.

Both portraits are PNG cutouts with a transparent background, so keep them as .png
(a .jpg would turn the transparent area black). Around 1400px wide is plenty.

PROJECT IMAGES (OPTIONAL)
-------------------------

/public/assets/projects/<slug>.png

Slugs to use:
  tcet-iste-webapp.png
  bol-khata.png
  heisenbug-ai.png
  fia-browser.png (slug: web-browser-p5)
  this-portfolio.png

Until a card image is dropped in, each project shows a bespoke coded visual plate,
so nothing looks broken without them. Use clean 1200 x 630 PNG OG cards without scrollbars.

WHY LOCAL FILES AND NOT THE GOOGLE PHOTOS LINKS
-----------------------------------------------

A Google Photos share link opens a web page viewer. It is not an image file, so it cannot
be used as an img source. Even a direct image URL from Google would be a cross-origin
request, and the browser blocks canvas from reading pixels of cross-origin images
(a CORS rule). The halftone and dither shaders read pixels from the portrait, so they need
the file served from this site. Saving the photos as local .png, .jpg or .webp files gives
instant loading, steady 60fps rendering and zero CORS errors.