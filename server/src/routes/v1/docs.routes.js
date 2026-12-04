import { Router } from 'express';
import { openApiSpec } from '../../docs/openapi.js';

const router = Router();

router.get('/openapi.json', (_req, res) => {
  res.status(200).json(openApiSpec);
});

router.get('/', (_req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.status(200).send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>BookBridge API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({ url: '/api/v1/docs/openapi.json', dom_id: '#swagger-ui' });
    </script>
  </body>
</html>`);
});

export default router;
