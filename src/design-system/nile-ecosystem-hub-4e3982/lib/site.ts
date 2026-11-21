import {
  Landmark,
  LineChart,
  Store,
  ArrowLeftRight,
  Coins,
  Rocket,
  type LucideIcon,
} from "lucide-react";

export const SITE = {
  name: "Nile Ecosystem",
  domain: "https://nileecosystem.com",
  tagline: "The Unified Digital Finance Ecosystem",
  defaultEmail: "owner@nileecosystem.com",
};

export interface Product {
  key: string;
  name: string;
  to: "/bank" | "/investment" | "/marketplace" | "/dex" | "/token" | "/presale";
  icon: LucideIcon;
  summary: string;
  status: string;
}

export const PRODUCTS: Product[] = [
  {
    key: "bank",
    name: "Nile Crypto Bank",
    to: "/bank",
    icon: Landmark,
    summary: "A digital finance dashboard for GBP, EUR, USD and digital assets in one secure account.",
    status: "In development",
  },
  {
    key: "investment",
    name: "Nile Investment",
    to: "/investment",
    icon: LineChart,
    summary: "Investment accounts and portfolio reporting with transparent terms and full history.",
    status: "Awaiting legal approval",
  },
  {
    key: "marketplace",
    name: "Nile Marketplace",
    to: "/marketplace",
    icon: Store,
    summary: "Genuine software licences, gift cards, eSIMs and token-creation services.",
    status: "In development",
  },
  {
    key: "dex",
    name: "Nile DEX",
    to: "/dex",
    icon: ArrowLeftRight,
    summary: "A non-custodial exchange interface with verified pricing and clear risk disclosures.",
    status: "In development",
  },
  {
    key: "token",
    name: "NILE Token",
    to: "/token",
    icon: Coins,
    summary: "The native token connecting every Nile product.",
    status: "Contract not yet deployed",
  },
  {
    key: "presale",
    name: "NILE Token Presale",
    to: "/presale",
    icon: Rocket,
    summary: "A dedicated, verifiable sale platform with phase-by-phase progress.",
    status: "Not yet open",
  },
];
