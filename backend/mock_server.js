const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8080;
const DATA_PATH = path.join(__dirname, 'data', 'recipes.json');

// Read recipes data
let recipes = [];
try {
  const data = fs.readFileSync(DATA_PATH, 'utf8');
  recipes = JSON.parse(data);
  console.log(`Loaded ${recipes.length} recipes from data/recipes.json`);
} catch (err) {
  console.error('Failed to load recipes:', err);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  
  if (req.method === 'GET' && url.pathname === '/recipes') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(recipes));
    return;
  }

  const match = url.pathname.match(/^\/recipes\/(\d+)$/);
  if (req.method === 'GET' && match) {
    const id = parseInt(match[1], 10);
    const found = recipes.find(r => r.id === id);

    if (!found) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Recipe not found' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(found));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

server.listen(PORT, () => {
  console.log(`Mock server starting on :${PORT}`);
});
