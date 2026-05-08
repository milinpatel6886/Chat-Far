const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function (app) {
  // Proxy /api requests
  app.use(
    "/api",
    createProxyMiddleware({
      target: "http://localhost:5000",
      changeOrigin: true,
    })
  );
  // Proxy /uploads so images load via relative path (no CORS issue)
  app.use(
    "/uploads",
    createProxyMiddleware({
      target: "http://localhost:5000",
      changeOrigin: true,
    })
  );
};
