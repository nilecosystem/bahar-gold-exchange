export function txExplorerUrl(network: string, tx: string) {
  const n = network.toUpperCase();
  const h = encodeURIComponent(tx.trim());
  if (n.includes("TRC") || n.includes("TRON")) return `https://tronscan.org/#/transaction/${h}`;
  if (n.includes("BEP") || n.includes("BSC")) return `https://bscscan.com/tx/${h}`;
  if (n.includes("ERC") || n.includes("ETH")) return `https://etherscan.io/tx/${h}`;
  if (n.includes("POLY") || n.includes("MATIC")) return `https://polygonscan.com/tx/${h}`;
  if (n.includes("SOL")) return `https://solscan.io/tx/${h}`;
  if (n.includes("TON")) return `https://tonviewer.com/transaction/${h}`;
  if (n.includes("BTC")) return `https://mempool.space/tx/${h}`;
  return `https://blockchair.com/search?q=${h}`;
}
