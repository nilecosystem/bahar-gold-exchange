export function storePageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | NileUSDT` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | NileUSDT` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
