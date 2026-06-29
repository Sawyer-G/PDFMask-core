'use client';

import { useEffect, useState } from 'react';

export default function ApiDocsPage() {
  const [swaggerSpec, setSwaggerSpec] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSwagger = async () => {
      try {
        // 动态加载Swagger UI CSS from CDN
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui.css';
        document.head.appendChild(link);

        // 从服务端API获取Swagger规范
        const response = await fetch('/api/swagger');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const spec = await response.json();
        setSwaggerSpec(spec);
      } catch (err) {
        console.error('Error loading Swagger:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    void loadSwagger();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">正在加载API文档...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive mb-4">加载失败</h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  if (!swaggerSpec) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">正在初始化...</p>
        </div>
      </div>
    );
  }

  // 创建Swagger UI的HTML内容，直接嵌入规范数据
  const swaggerHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>API Documentation</title>
      <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui.css" />
      <style>
        html { box-sizing: border-box; overflow: -moz-scrollbars-vertical; overflow-y: scroll; }
        *, *:before, *:after { box-sizing: inherit; }
        body { margin:0; background: #fafafa; }
        .loading { 
          display: flex; 
          justify-content: center; 
          align-items: center; 
          height: 200px; 
          font-family: sans-serif; 
          color: #666; 
        }
      </style>
    </head>
    <body>
      <div id="swagger-ui">
        <div class="loading">正在加载API文档...</div>
      </div>
      <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-bundle.js"></script>
      <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-standalone-preset.js"></script>
      <script>
        window.onload = function() {
          try {
            // 直接使用规范数据，而不是URL
            const spec = ${JSON.stringify(swaggerSpec)};
            
            const ui = SwaggerUIBundle({
              spec: spec,
              dom_id: '#swagger-ui',
              deepLinking: true,
              presets: [
                SwaggerUIBundle.presets.apis,
                SwaggerUIStandalonePreset
              ],
              plugins: [
                SwaggerUIBundle.plugins.DownloadUrl
              ],
              layout: "StandaloneLayout",
              docExpansion: "list",
              defaultModelsExpandDepth: 2,
              defaultModelExpandDepth: 2,
              displayRequestDuration: true,
              tryItOutEnabled: true,
              supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
              showExtensions: true,
              showCommonExtensions: true
            });
          } catch (error) {
            document.getElementById('swagger-ui').innerHTML = 
              '<div class="loading" style="color: red;">加载失败: ' + error.message + '</div>';
          }
        };
      </script>
    </body>
    </html>
  `;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            PDFredact API 文档
          </h1>
          <p className="text-muted-foreground">
            完整的API接口文档，包含所有可用的端点和参数说明
          </p>
        </div>

        <div className="bg-card rounded-lg shadow-lg overflow-hidden">
          <iframe
            srcDoc={swaggerHtml}
            style={{
              width: '100%',
              height: '800px',
              border: 'none',
              borderRadius: '8px',
            }}
            title="API Documentation"
          />
        </div>
      </div>
    </div>
  );
}
