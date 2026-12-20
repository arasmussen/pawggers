const fs = require('fs');
const path = require('path');

const ImagesDir = path.resolve(__dirname, '../images');

// Returns an endpoint that serves one PNG from src/images.
module.exports = function serveImage(filename) {
  const file = path.resolve(ImagesDir, path.basename(filename));
  let contents = null;

  return function(request, response) {
    if (!contents) {
      try {
        contents = fs.readFileSync(file);
      } catch (error) {
        console.log(`[image] could not read ${file}: ${error.message}`);
        response.writeHead(404);
        response.end();
        return;
      }
    }

    response.writeHead(200, {
      'Content-Type': 'image/png',
      'Content-Length': contents.length,
      'Cache-Control': 'public, max-age=3600',
    });
    response.end(contents);
  };
};
