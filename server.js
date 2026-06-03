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

function proxyToWhoop(path, method, body, res) {
  const options = {
    hostname: 'api.prod.whoop.com',
    path,
    method,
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

function proxyApiCall(path, token, res) {
  const options = {
    hostname: 'api.prod.whoop.com',
    path,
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

  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  // Token exchange
  if (req.method === 'POST' && parsed.pathname === '/token') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      proxyToWhoop('/oauth/oauth2/token', 'POST', body, res);
    });
    return;
  }

  // WHOOP API proxy — passes token from Authorization header
  if (req.method === 'GET' && parsed.pathname.startsWith('/api/')) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) {
      res.writeHead(401, CORS_HEADERS);
      res.end(JSON.stringify({ error: 'No token' }));
      return;
    }
    const whoopPath = '/developer/v1' + parsed.pathname.replace('/api', '') + req.url.slice(req.url.indexOf(parsed.pathname) + parsed.pathname.length);
    proxyApiCall(whoopPath, token, res);
    return;
  }

  // Health check
  if (parsed.pathname === '/') {
    res.writeHead(200, CORS_HEADERS);
    res.end(JSON.stringify({ status: 'WHOOP proxy running' }));
    return;
  }

  res.writeHead(404, CORS_HEADERS);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => console.log(`WHOOP proxy running on port ${PORT}`));
