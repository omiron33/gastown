import { NextResponse } from "next/server";

const YAHOO_FINANCE_URL =
  "https://query1.finance.yahoo.com/v8/finance/chart/TSLA?interval=1d&range=5d";

export async function GET() {
  try {
    const res = await fetch(YAHOO_FINANCE_URL, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; TslaBot/1.0)",
      },
      next: { revalidate: 10 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to fetch from Yahoo Finance" },
        { status: res.status }
      );
    }

    const data = await res.json();
    const result = data.chart?.result?.[0];
    if (!result) {
      return NextResponse.json({ error: "No data returned" }, { status: 500 });
    }

    const meta = result.meta;
    const quote = result.indicators?.quote?.[0];
    const timestamps = result.timestamp || [];
    const closes = quote?.close || [];

    const sparkline = timestamps
      .map((ts: number, i: number) => ({
        time: ts,
        price: closes[i],
      }))
      .filter((d: { time: number; price: number | null }) => d.price !== null);

    const regularMarketPrice = meta.regularMarketPrice ?? 0;
    const previousClose = meta.previousClose ?? meta.chartPreviousClose ?? 0;
    const change = regularMarketPrice - previousClose;
    const changePercent = previousClose
      ? ((change / previousClose) * 100).toFixed(2)
      : "0.00";

    return NextResponse.json({
      symbol: meta.symbol,
      price: regularMarketPrice,
      previousClose,
      change: change.toFixed(2),
      changePercent,
      dayLow: meta.regularMarketDayLow ?? null,
      dayHigh: meta.regularMarketDayHigh ?? null,
      fiftyTwoWeekLow: meta.fiftyTwoWeekLow ?? null,
      fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh ?? null,
      marketState: meta.marketState ?? "UNKNOWN",
      sparkline,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("TSLA API error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
