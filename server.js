require('dotenv').config();
const express = require('express');
const puppeteer = require('puppeteer');
const basicAuth = require('express-basic-auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse JSON bodies
app.use(express.json({ limit: '10mb' }));

// Basic authentication middleware
app.use(basicAuth({
    users: { 
        [process.env.AUTH_USERNAME]: process.env.AUTH_PASSWORD 
    },
    challenge: true,
    realm: 'Puppeteer Screenshot Service'
}));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'puppeteer-screenshot' });
});

// Screenshot endpoint
app.post('/screenshot', async (req, res) => {
    const { url } = req.body;
    
    if (!url) {
        return res.status(400).json({ 
            success: false,
            error: 'URL parameter is required in request body',
            usage: {
                method: 'POST',
                body: { url: 'https://example.com' }
            }
        });
    }

    // Validate URL format
    try {
        new URL(url);
    } catch (error) {
        return res.status(400).json({ 
            success: false,
            error: 'Invalid URL format',
            message: error.message
        });
    }

    let browser;
    try {
        console.log(`Taking screenshot of: ${url}`);
        
        // Launch browser
        browser = await puppeteer.launch({
            headless: 'new',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu'
            ]
        });

        const page = await browser.newPage();
        
        // Set viewport size
        await page.setViewport({
            width: 1920,
            height: 1080,
            deviceScaleFactor: 1,
        });

        // Set timeout for navigation
        await page.goto(url, {
            waitUntil: 'networkidle2',
            timeout: 30000
        });

        // Take screenshot
        const screenshot = await page.screenshot({
            type: 'png',
            fullPage: true
        });

        await browser.close();

        // Convert to base64 and return JSON response
        const base64Image = screenshot.toString('base64');
        const timestamp = new Date().toISOString();

        res.json({
            success: true,
            data: {
                url: url,
                screenshot: {
                    data: base64Image,
                    format: 'png',
                    encoding: 'base64'
                },
                metadata: {
                    timestamp: timestamp,
                    viewport: {
                        width: 1920,
                        height: 1080
                    },
                    fullPage: true
                }
            }
        });

        console.log(`Screenshot completed for: ${url}`);

    } catch (error) {
        console.error('Screenshot error:', error);
        
        if (browser) {
            await browser.close();
        }

        res.status(500).json({ 
            error: 'Failed to capture screenshot',
            message: error.message
        });
    }
});

// Root endpoint with API documentation
app.get('/', (req, res) => {
    res.json({
        service: 'Puppeteer Screenshot Service',
        version: '1.0.0',
        endpoints: {
            health: {
                path: '/health',
                method: 'GET',
                description: 'Service health check'
            },
            screenshot: {
                path: '/screenshot',
                method: 'POST',
                description: 'Capture screenshot of a URL',
                body: {
                    url: 'Target URL to screenshot (required)'
                },
                response: {
                    success: true,
                    data: {
                        url: 'string',
                        screenshot: {
                            data: 'base64-encoded PNG',
                            format: 'png',
                            encoding: 'base64'
                        },
                        metadata: {
                            timestamp: 'ISO string',
                            viewport: { width: 1920, height: 1080 },
                            fullPage: true
                        }
                    }
                },
                example: {
                    request: {
                        method: 'POST',
                        url: '/screenshot',
                        body: { url: 'https://example.com' }
                    }
                }
            }
        },
        authentication: 'Basic Auth required for all endpoints'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Puppeteer Screenshot Service running on port ${PORT}`);
    console.log(`Authentication: ${process.env.AUTH_USERNAME ? 'Enabled' : 'Disabled'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
    });
});
