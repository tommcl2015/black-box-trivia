FRONTLINE COMMAND
An open source, top-down 3D strategy game that runs in a web browser.

Run it: serve this folder with any web server, for example "python3 -m http.server", then open http://localhost:8000
(Opening index.html straight from disk does not work, because browsers block loading the textures that way.)

index.html   page and sidebar          game.js      rules, computer opponent, controls. Unit costs and strengths are at the top
view.js      3D graphics               models.js    vehicles, buildings and trees, all built in code
sound.js     sound effects, made in code
terrain.js   real elevation data       tex/         photo textures

Licence: MIT, see LICENSE.txt. Sources of data and textures: see CREDITS.txt.
