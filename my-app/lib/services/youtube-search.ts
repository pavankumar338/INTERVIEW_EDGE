/**
 * YouTube Search Service using SerpAPI
 * Fetches real, verified YouTube video tutorials matching specific candidate answer gaps.
 */

export interface YouTubeVideoResult {
    title: string;
    url: string;
    channel?: string;
    duration?: string;
    description?: string;
    thumbnail?: string;
}

export async function searchYouTubeVideos(query: string, maxResults = 1): Promise<YouTubeVideoResult[]> {
    const apiKey = process.env.SERP_API_KEY;
    if (!apiKey) {
        console.warn("[YouTube Search] SERP_API_KEY is not defined in environment variables.");
        return [];
    }

    try {
        const url = `https://serpapi.com/search.json?engine=youtube&search_query=${encodeURIComponent(query)}&api_key=${apiKey}`;
        const response = await fetch(url, { method: "GET" });

        if (!response.ok) {
            const errText = await response.text().catch(() => "");
            console.warn(`[YouTube Search] SerpAPI returned status ${response.status}:`, errText.slice(0, 200));
            return [];
        }

        const data = await response.json();
        const videoResults = data?.video_results || [];

        if (!Array.isArray(videoResults) || videoResults.length === 0) {
            return [];
        }

        return videoResults.slice(0, maxResults).map((v: any) => ({
            title: v.title || "Video Tutorial",
            url: v.link || `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
            channel: v.channel?.name,
            duration: v.duration,
            description: v.description,
            thumbnail: v.thumbnail?.static || v.thumbnail,
        }));
    } catch (err: any) {
        console.warn("[YouTube Search] Fetch error querying SerpAPI:", err.message);
        return [];
    }
}
