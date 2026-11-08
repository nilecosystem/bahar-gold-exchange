export function storePageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | NilUSDT(NUshop)` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | NilUSDT(NUshop)` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
