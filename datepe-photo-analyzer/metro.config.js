const http = require('http');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => (req, res, next) => {
    if (req.url && req.url.startsWith('/api/')) {
      const proxyReq = http.request(
        {
          hostname: '127.0.0.1',
          port: 4000,
          path: req.url,
          method: req.method,
          headers: { ...req.headers, host: '127.0.0.1:4000' },
        },
        (proxyRes) => {
          res.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
          proxyRes.pipe(res);
        }
      );

      proxyReq.on('error', () => {
        if (!res.headersSent) {
          res.writeHead(502, { 'Content-Type': 'application/json' });
        }
        res.end(
          JSON.stringify({
            error: {
              code: 'BACKEND_UNAVAILABLE',
              message:
                'The analysis server is unavailable. Check that the backend is running.',
            },
          })
        );
      });

      req.on('aborted', () => proxyReq.destroy());
      req.pipe(proxyReq);
      return;
    }

    return middleware(req, res, next);
  },
};

module.exports = withNativeWind(config, { input: './global.css' });
