import { NextRequest, NextResponse } from "next/server";
import { fetchAggregatedNews } from "@/lib/rss";
import type { NewsCategory, WorldRegion } from "@/types/news";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const country = searchParams.get("country");
    const query = searchParams.get("q");
    const category = searchParams.get("category") as NewsCategory | "all" | null;
    const region = searchParams.get("region") as WorldRegion | null;
    const forceRefresh = searchParams.get("refresh") === "1";

    const result = await fetchAggregatedNews({
      country,
      query,
      forceRefresh,
    });

    let filtered = result.articles;
    if (category && category !== "all") {
      filtered = filtered.filter((a) => a.category === category);
    }
    if (region && region !== "Global") {
      filtered = filtered.filter((a) => a.region === region);
    }

    return NextResponse.json(
      {
        ...result,
        articles: filtered,
        totalCount: filtered.length,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (err) {
    console.error("Failed to fetch aggregated news:", err);
    return NextResponse.json(
      { error: "Unable to aggregate global news feeds right now." },
      { status: 500 }
    );
  }
}
