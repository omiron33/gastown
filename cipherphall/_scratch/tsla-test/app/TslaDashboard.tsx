"use client";

import { useEffect, useState, useCallback } from "react";

interface SparklinePoint {
  time: number;
  price: number;
}

interface TslaData {
  symbol: string;
  price: number;
  previousClose: number;
  change: string;
  changePercent: string;
  dayLow: number | null;
  dayHigh: number | null;
  fiftyTwoWeekLow: number | null;
  fiftyTwoWeekHigh: number | null;
  marketState: string;
  sparkline: SparklinePoint[];
  updatedAt: string;
}

function Sparkline({ data }: { data: SparklinePoint[] }) {
  if (data.length < 2) return null;

  const prices = data.map((d) => d.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;

  const width = 120;
  const height = 40;
  const padding = 4;

  const points = data
    .map((d, i) => {
      const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
      const y =
        height - padding - ((d.price - min) / range) * (height - 2 * padding);
      return `${x},${y}`;
    })
    .join(" ");

  const isUp = prices[prices.length - 1] >= prices[0];

  return (
    <svg width={width} height={height} className="sparkline">
      <polyline
        fill="none"
        stroke={isUp ? "#00ff88" : "#ff4466"}
        strokeWidth="2"
        points={points}
      />
    </svg>
  );
}

export default function TslaDashboard() {
  const [data, setData] = useState<TslaData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/tsla");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const isPositive = data ? parseFloat(data.change) >= 0 : false;

  return (
    <div className="dashboard">
      <header className="header">
        <h1>TSLA</h1>
        <span className="market-state">{data?.marketState || "..."}</span>
      </header>

      {loading && !data && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}

      {data && (
        <>
          <div className="price-section">
            <span className="price">${data.price.toFixed(2)}</span>
            <span className={`change ${isPositive ? "up" : "down"}`}>
              {isPositive ? "+" : ""}
              {data.change} ({isPositive ? "+" : ""}
              {data.changePercent}%)
            </span>
          </div>

          <div className="sparkline-container">
            <Sparkline data={data.sparkline} />
          </div>

          <div className="ranges">
            <div className="range-row">
              <span className="label">Day Range</span>
              <span className="value">
                ${data.dayLow?.toFixed(2) ?? "—"} - $
                {data.dayHigh?.toFixed(2) ?? "—"}
              </span>
            </div>
            <div className="range-row">
              <span className="label">52W Range</span>
              <span className="value">
                ${data.fiftyTwoWeekLow?.toFixed(2) ?? "—"} - $
                {data.fiftyTwoWeekHigh?.toFixed(2) ?? "—"}
              </span>
            </div>
          </div>

          <footer className="footer">
            Updated: {new Date(data.updatedAt).toLocaleTimeString()}
          </footer>
        </>
      )}
    </div>
  );
}
