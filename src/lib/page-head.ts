export function storePageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | Bahar Coin` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | Bahar Coin` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
