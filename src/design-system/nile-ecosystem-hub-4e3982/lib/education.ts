export interface Article {
  slug: string;
  category: "Blockchain basics" | "Security" | "Transactions" | "Risk" | "Tokenomics" | "Using Nile";
  title: string;
  summary: string;
  body: string[];
}

export const ARTICLES: Article[] = [
  {
    slug: "what-is-a-blockchain",
    category: "Blockchain basics",
    title: "What is a blockchain?",
    summary: "A shared record that many computers keep in sync, so no single party can quietly change it.",
    body: [
      "A blockchain is a ledger — a list of transactions — copied across many independent computers. New transactions are grouped into blocks, and each block references the one before it, which is why it is called a chain.",
      "Because every participant holds a copy and checks new blocks against agreed rules, changing past entries would require overpowering most of the network. That is what makes confirmed transactions very hard to reverse.",
      "Different blockchains (Ethereum, BNB Smart Chain, TRON, Bitcoin, Solana and others) are separate networks. Assets on one network do not automatically exist on another.",
    ],
  },
  {
    slug: "wallets-and-keys",
    category: "Security",
    title: "Wallets, private keys and seed phrases",
    summary: "Whoever has your seed phrase controls your funds. Never share it — with anyone.",
    body: [
      "A wallet does not store coins; it stores the keys that prove you can move them. Your seed phrase (usually 12 or 24 words) can recreate those keys on any device.",
      "Write your seed phrase on paper and store it somewhere safe and offline. Do not photograph it, email it, or keep it in a notes app or cloud drive.",
      "No legitimate company, support agent or website will ever ask for your seed phrase. Nile staff will never ask for it. Anyone who does is attempting theft.",
      "Turn on two-factor authentication for every exchange or platform account you use, and prefer an authenticator app over SMS.",
    ],
  },
  {
    slug: "choosing-the-right-network",
    category: "Transactions",
    title: "Choosing the right network",
    summary: "The same token can exist on several networks. Sending on the wrong one can lose your funds.",
    body: [
      "USDT, for example, exists as TRC20 (TRON), ERC20 (Ethereum), BEP20 (BNB Smart Chain) and more. These are different tokens on different networks, even though they share a name.",
      "Before sending, confirm that the receiving address and the network match exactly what the recipient specified. Addresses on EVM networks look alike (0x…), so a matching address format does not mean a matching network.",
      "Network fees differ. Make sure you hold enough of the network's native coin (ETH, BNB, TRX, etc.) to pay the fee.",
      "When in doubt, send a small test amount first and confirm it arrived.",
    ],
  },
  {
    slug: "verifying-a-transaction",
    category: "Transactions",
    title: "How to verify a transaction",
    summary: "Use a block explorer to check the sender, recipient, amount, token and confirmations yourself.",
    body: [
      "Every transaction has a hash (an ID). Paste it into the correct block explorer for the network — for example Etherscan for Ethereum, BscScan for BNB Smart Chain or Tronscan for TRON.",
      "Check five things: the status (success or failed), the recipient address, the token contract, the amount, and the number of confirmations.",
      "A screenshot is not proof. Only the on-chain record counts. Nile credits deposits and presale purchases only after its own systems independently verify the transaction.",
    ],
  },
  {
    slug: "crypto-risk",
    category: "Risk",
    title: "Understanding cryptocurrency risk",
    summary: "Prices can fall sharply, transactions cannot be undone, and scams are common.",
    body: [
      "Digital asset prices can move by large amounts in hours. Some tokens lose all of their value.",
      "Transactions are generally irreversible. If you send to a wrong address or a scammer, recovery is usually impossible.",
      "Smart contracts can contain bugs. Audits reduce but do not remove this risk.",
      "Regulation varies by country and can change, which may affect what you can buy, hold or sell.",
    ],
  },
  {
    slug: "investment-red-flags",
    category: "Risk",
    title: "Investment red flags",
    summary: "Guaranteed or fixed high daily returns are the most common sign of a scam.",
    body: [
      "No legitimate product can guarantee a fixed daily return. Even 1% a day compounds to over 3,000% a year — far beyond what any real investment produces.",
      "Be cautious when returns depend on recruiting new members, when withdrawals are delayed or discouraged, or when you are pressured to reinvest.",
      "Ask: who holds my money, what generates the return, who regulates this, and how do I withdraw? If the answers are vague, walk away.",
    ],
  },
  {
    slug: "tokenomics-basics",
    category: "Tokenomics",
    title: "Reading tokenomics",
    summary: "Supply, allocation and vesting tell you who holds a token and when it can be sold.",
    body: [
      "Total supply is the maximum number of tokens. Circulating supply is how many can be traded today.",
      "Allocation shows how supply is split — for example between the community, the team, reserves and the sale. The percentages must add up to 100%.",
      "Vesting and unlock schedules show when locked tokens become transferable. Large unlocks can affect the market price.",
      "Always confirm the official contract address from the project's own website before buying.",
    ],
  },
  {
    slug: "getting-started-with-nile",
    category: "Using Nile",
    title: "Getting started with your Nile account",
    summary: "Create an account, secure it with 2FA, and know where to find official information.",
    body: [
      "Create your account with email or Google, then confirm your email address.",
      "Open Security in your dashboard and turn on two-factor authentication with an authenticator app.",
      "Official NILE contract addresses are published only on the NILE Token page. Product status for every service is shown on its own page.",
      "If anything looks wrong, open a ticket from your dashboard. Our team will never ask for your seed phrase or for payment by direct message.",
    ],
  },
];

export const CATEGORIES = Array.from(new Set(ARTICLES.map((a) => a.category)));
