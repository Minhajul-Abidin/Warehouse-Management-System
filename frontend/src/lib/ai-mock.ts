import { products, orders, suppliers, topProducts } from "@/data/mock";

export async function mockAIResponse(userMessage: string): Promise<string> {
  await new Promise((r) => setTimeout(r, 700 + Math.random() * 900));
  const msg = userMessage.toLowerCase();

  if (
    msg.includes("low stock") ||
    msg.includes("reorder") ||
    msg.includes("restock")
  ) {
    const low = products.filter(
      (p) => p.status === "low-stock" || p.status === "out-of-stock",
    );
    if (low.length === 0) return "All products are currently well-stocked. 🎉";
    return (
      `I found ${low.length} products that need attention:\n\n` +
      low
        .map(
          (p) =>
            `• ${p.name} — ${p.qty} in stock (reorder at ${p.reorderLevel}) · ${p.location}`,
        )
        .join("\n") +
      `\n\nRecommendation: place a reorder this week. The consumables category has the tightest margin — prioritize ${low[0]?.name ?? "consumables"} to avoid a stockout.`
    );
  }

  if (msg.includes("top") || msg.includes("best") || msg.includes("sell")) {
    return (
      `Top-selling products (last 7 days):\n\n` +
      topProducts
        .map((p, i) => `${i + 1}. ${p.name} — ${p.sold} units`)
        .join("\n") +
      `\n\nConsumables are driving volume. Consider a bulk-pricing promotion on the leader to capitalize on momentum.`
    );
  }

  if (
    msg.includes("trend") ||
    msg.includes("revenue") ||
    msg.includes("order")
  ) {
    return (
      `Order & revenue analysis (last 7 days):\n\n` +
      `• ${orders.length} sample orders in the dataset\n` +
      `• Peak day: Nov 20 with 31 orders and $7,850 revenue\n` +
      `• Revenue growing faster than order count — customers are buying more per order\n\n` +
      `Suggestion: bundle high-velocity consumables with the scanners to raise AOV further.`
    );
  }

  if (msg.includes("supplier")) {
    const sorted = [...suppliers].sort((a, b) => a.onTimePct - b.onTimePct);
    return (
      `Supplier health check:\n\n` +
      sorted
        .map(
          (s) =>
            `• ${s.name} — ${s.onTimePct}% on-time, ${s.leadTimeDays}d lead ${s.active ? "" : "(inactive)"}`,
        )
        .join("\n") +
      `\n\nRecommendation: ${sorted[0].name} is underperforming (${sorted[0].onTimePct}% on-time). Consider an alternate source for their category.`
    );
  }

  if (msg.includes("stock") || msg.includes("inventory")) {
    return (
      `Inventory snapshot:\n\n` +
      `• ${products.length} active SKUs across ${new Set(products.map((p) => p.category)).size} categories\n` +
      `• ${products.filter((p) => p.status === "out-of-stock").length} out of stock\n` +
      `• ${products.filter((p) => p.status === "low-stock").length} below reorder level\n\n` +
      `The out-of-stock item is a blocker for equipment orders — escalate to procurement today.`
    );
  }

  if (
    msg.includes("forecast") ||
    msg.includes("predict") ||
    msg.includes("next week")
  ) {
    return (
      `7-day forecast based on recent velocity:\n\n` +
      `• Expected orders: 28–32 per day\n` +
      `• Expected revenue: ~$7,000–8,500 per day\n` +
      `• Stockout risk: Barcode Labels within ~2 days at current pace\n` +
      `• Lost sales already likely on Pallet Jack (out of stock)\n\n` +
      `Acting now on consumables avoids a potential 30–40% revenue impact.`
    );
  }

  return (
    `I can analyze your warehouse data. Try asking me:\n\n` +
    `• "Which products need reordering?"\n` +
    `• "Show my top-selling products"\n` +
    `• "Analyze supplier performance"\n` +
    `• "What's my revenue trend?"\n` +
    `• "Forecast next week's orders"\n\n` +
    `Or describe anything you want to know about inventory, orders, or suppliers.`
  );
}
