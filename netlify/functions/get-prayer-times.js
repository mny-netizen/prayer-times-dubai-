// Netlify serverless function to fetch prayer times RSS feed
// This acts like curl - fetching from server-side to avoid CORS

exports.handler = async (event, context) => {
  const cityID = event.queryStringParameters?.cityID || '18236';
  const RSS_URL = `https://namazvakti.com/DailyRSS.php?cityID=${cityID}`;
  
  try {
    // Fetch with user-agent to appear as a normal browser
    const response = await fetch(RSS_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*',
        'Accept-Language': 'en-US,en;q=0.9,tr;q=0.8',
        'Cache-Control': 'no-cache'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const xmlText = await response.text();
    
    // Parse the RSS to extract prayer times
    const times = parseRSSFeed(xmlText);
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600' // Cache for 1 hour
      },
      body: JSON.stringify({
        success: true,
        cityID: cityID,
        date: new Date().toISOString().split('T')[0],
        times: times,
        rawXML: xmlText.substring(0, 500) // First 500 chars for debugging
      })
    };
    
  } catch (error) {
    console.error('Error fetching RSS:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: false,
        error: 'Failed to fetch prayer times',
        message: error.message
      })
    };
  }
};

// Parse RSS XML to extract prayer times
function parseRSSFeed(xmlText) {
  const times = {};
  
  // Extract description content between <description> tags
  const descMatch = xmlText.match(/<description>([\s\S]*?)<\/description>/);
  if (!descMatch) {
    return times;
  }
  
  const content = descMatch[1];
  
  // Remove HTML entities and tags
  const cleanContent = content
    .replace(/&lt;br&gt;/g, '\n')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, '\n');
  
  // Parse each line for prayer times
  const lines = cleanContent.split('\n').filter(line => line.trim());
  
  lines.forEach(line => {
    // Match pattern: "Prayer Name : HH:MM"
    // Using a more flexible pattern to catch Turkish characters
    const match = line.match(/([^\:]+)\s*:\s*(\d{2}:\d{2})/);
    if (match) {
      const prayerName = match[1].trim();
      const time = match[2].trim();
      times[prayerName] = time;
    }
  });
  
  return times;
}
