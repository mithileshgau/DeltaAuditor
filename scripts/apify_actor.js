const Apify = require('apify');
const { PlaywrightCrawler, Dataset } = Apify;

const USER_AGENTS = {
    Android: 'Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
    iPhone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    Chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
};

const PROXY_URLS = {
    Brazil: 'http://proxy-brazil.residential.apify.com:8000',
    Japan: 'http://proxy-japan.residential.apify.com:8000',
    Germany: 'http://proxy-germany.residential.apify.com:8000',
};

async function extractPrice(page) {
    try {
        const priceText = await page.$eval('[data-price], .price, .product-price', el => el.textContent.trim());
        const priceMatch = priceText.match(/[\d,]+\.?\d*/);
        const currencyMatch = priceText.match(/[$€£¥₹]/);

        const price = parseFloat((priceMatch?.[0] || '0').replace(/,/g, ''));
        const currencySymbol = currencyMatch?.[0] || '$';

        const currencyMap = {
            '$': 'USD',
            '€': 'EUR',
            '£': 'GBP',
            '¥': 'JPY',
            '₹': 'INR',
        };

        return {
            price,
            currency: currencyMap[currencySymbol] || 'USD',
        };
    } catch (error) {
        console.log('Price extraction failed:', error.message);
        return { price: 0, currency: 'USD' };
    }
}

async function main() {
    const input = await Apify.getInput();
    const { targetUrl, proxyCountry = 'Brazil', userAgent = 'Chrome' } = input;

    const proxyUrl = PROXY_URLS[proxyCountry] || PROXY_URLS.Brazil;
    const agent = USER_AGENTS[userAgent] || USER_AGENTS.Chrome;

    const crawler = new PlaywrightCrawler({
        maxRequestsPerCrawl: 1,
        useSessionPool: true,
        sessionPoolOptions: {
            maxPoolSize: 1,
        },
        launchContext: {
            launchOptions: {
                headless: true,
                proxy: {
                    server: proxyUrl,
                },
            },
        },
        requestHandler: async ({ page, request }) => {
            console.log(`Scraping ${request.url} from ${proxyCountry} with ${userAgent} user agent`);

            await page.setUserAgent(agent);

            const response = await page.goto(request.url, { waitUntil: 'networkidle2', timeout: 30000 });

            if (!response.ok()) {
                console.log(`Response status: ${response.status()}`);
            }

            await page.waitForTimeout(2000);

            const { price, currency } = await extractPrice(page);

            const result = {
                url: request.url,
                price,
                currency,
                proxyCountry,
                userAgent,
                timestamp: new Date().toISOString(),
            };

            await Dataset.pushData(result);

            console.log(`Extracted: $${price} ${currency} from ${proxyCountry}`);
        },
        errorHandler: async ({ request, error }) => {
            console.error(`Error handling ${request.url}:`, error.message);

            await Dataset.pushData({
                url: request.url,
                price: 0,
                currency: 'USD',
                proxyCountry,
                userAgent,
                error: error.message,
                timestamp: new Date().toISOString(),
            });
        },
    });

    await crawler.addRequests([targetUrl]);
    await crawler.run();
}

Apify.main();
