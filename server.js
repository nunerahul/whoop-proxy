const http = require('http');
const https = require('https');
const url = require('url');

const PORT = process.env.PORT || 3000;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json'
};

function proxyPost(path, body, res) {
  const options = {
    hostname: 'api.prod.whoop.com',
    path,
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(body)
    }
  };
  const req = https.request(options, (whoopRes) => {
    let data = '';
    whoopRes.on('data', chunk => data += chunk);
    whoopRes.on('end', () => {
      res.writeHead(whoopRes.statusCode, CORS_HEADERS);
      res.end(data);
    });
  });
  req.on('error', (e) => {
    res.writeHead(500, CORS_HEADERS);
    res.end(JSON.stringify({ error: e.message }));
  });
  req.write(body);
  req.end();
}

function proxyGet(whoopPath, token, res) {
  const options = {
    hostname: 'api.prod.whoop.com',
    path: whoopPath,
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` }
  };
  const req = https.request(options, (whoopRes) => {
    let data = '';
    whoopRes.on('data', chunk => data += chunk);
    whoopRes.on('end', () => {
      res.writeHead(whoopRes.statusCode, CORS_HEADERS);
      res.end(data);
    });
  });
  req.on('error', (e) => {
    res.writeHead(500, CORS_HEADERS);
    res.end(JSON.stringify({ error: e.message }));
  });
  req.end();
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';

  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  // Health check
  if (pathname === '/') {
    res.writeHead(200, CORS_HEADERS);
    res.end(JSON.stringify({ status: 'WHOOP proxy running' }));
    return;
  }

  // Token exchange
  if (req.method === 'POST' && pathname === '/token') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => proxyPost('/oauth/oauth2/token', body, res));
    return;
  }

  // API proxy - maps /api/recovery -> /developer/v1/recovery
  if (req.method === 'GET' && pathname.startsWith('/api/')) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) {
      res.writeHead(401, CORS_HEADERS);
      res.end(JSON.stringify({ error: 'No token' }));
      return;
    }
    const whoopPath = '/developer/v1/' + pathname.slice(5) + query;
    console.log('Proxying GET:', whoopPath);
    proxyGet(whoopPath, token, res);
    return;
  }

  res.writeHead(404, CORS_HEADERS);
  res.end(JSON.stringify({ error: 'Not found', path: pathname }));
});

server.listen(PORT, () => console.log(`WHOOP proxy running on port ${PORT}`));
