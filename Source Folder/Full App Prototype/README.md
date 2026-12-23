# WebHub Hire: full app prototype

Clickable demo of the whole app. Open `index.html` through any web server (or a Vercel preview).

- `index.html`: page shell
- `style.css`: webhubapps.com colors, font and layout
- `universe.js`: our signature transition. Call `signature.play({x, y, color, swap})`
- `data.js`: sample jobs, people and applications (all made up)
- `app.js`: screens, routing and actions
- `assets/`: chrome W logo, mark and font

There is no backend yet. Demo state is saved in the visitor's own browser, and no emails are sent.
