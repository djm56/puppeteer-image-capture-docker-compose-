# Puppeteer Screenshot Service

A Docker-based Puppeteer service that captures screenshots of web pages via a REST API with basic authentication.

## Features

- 📸 Full-page screenshot capture
- 🔐 Basic authentication for security
- 🐳 Fully containerized with Docker Compose
- 🚀 Easy deployment and configuration
- 📊 Compatible with n8n and other automation tools

## Quick Start

### 1. Configure Environment Variables

Edit the `.env` file and set your credentials:

```bash
AUTH_USERNAME=your_username
AUTH_PASSWORD=your_secure_password
PORT=3000
DOMAIN=puppeteer.domain.com
```

### 2. Build and Start the Service

```bash
docker-compose up -d --build
```

### 3. Verify the Service

```bash
curl -u your_username:your_secure_password http://localhost:3000/health
```

## API Endpoints

### Health Check
```bash
GET /health
```

### Capture Screenshot
```bash
POST /screenshot
Content-Type: application/json

{
  "url": "https://example.com"
}
```

**Example with curl:**
```bash
curl -X POST \
  -u admin:changeme123 \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}' \
  http://localhost:3000/screenshot
```

**Response:**
```json
{
  "success": true,
  "data": {
    "url": "https://example.com",
    "screenshot": {
      "data": "iVBORw0KGgoAAAANSUhEUgAA...",
      "format": "png",
      "encoding": "base64"
    },
    "metadata": {
      "timestamp": "2024-01-07T10:30:00.000Z",
      "viewport": {
        "width": 1920,
        "height": 1080
      },
      "fullPage": true
    }
  }
}
```

## Usage with n8n

1. Use an **HTTP Request** node
2. Set method to `POST`
3. URL: `http://puppeteer.domain.com/screenshot`
4. Authentication: Basic Auth
   - Username: Your configured username
   - Password: Your configured password
5. Body Content Type: `JSON`
6. Body:
   ```json
   {
     "url": "https://example.com"
   }
   ```
7. Response format: `JSON`

The response will contain:
- `data.screenshot.data`: Base64-encoded PNG image
- `data.url`: The URL that was captured
- `data.metadata`: Screenshot metadata (timestamp, viewport, etc.)

To extract the image for comparison, use a **Function** node to decode the base64 data:
```javascript
const base64Data = $node["HTTP Request"].json.data.screenshot.data;
const imageBuffer = Buffer.from(base64Data, 'base64');
return { imageBuffer };
```

## Domain Setup

To access via `puppeteer.domain.com`:

1. Point your DNS A record to your server's IP
2. Set up a reverse proxy (nginx/traefik) to forward requests to port 3000
3. Optional: Add SSL/TLS certificates

### Example Nginx Configuration

```nginx
server {
    listen 80;
    server_name puppeteer.domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## File Structure

```
.
├── docker-compose.yml    # Docker Compose configuration
├── Dockerfile           # Container build instructions
├── server.js           # Express API server
├── package.json        # Node.js dependencies
├── .env               # Environment variables (configure this!)
├── .gitignore         # Git ignore rules
└── README.md          # This file
```

## Configuration Options

### Environment Variables (.env)

- `PORT`: Server port (default: 3000)
- `AUTH_USERNAME`: Basic auth username
- `AUTH_PASSWORD`: Basic auth password
- `DOMAIN`: Your domain name

### Screenshot Settings

Modify in `server.js` if needed:
- Viewport: 1920x1080 (default)
- Screenshot type: PNG
- Full page: true
- Timeout: 30 seconds

## Troubleshooting

### Container won't start
```bash
docker-compose logs puppeteer
```

### Permission issues
The container runs as non-root user `pptruser`. Ensure proper permissions on mounted volumes.

### Memory issues
Increase `shm_size` in docker-compose.yml if you encounter memory-related crashes.

## Security Notes

- ⚠️ Change default credentials in `.env` before deploying
- Consider using environment-specific .env files
- Use HTTPS in production
- Implement rate limiting for production use
- Validate and sanitize input URLs

## License

MIT
