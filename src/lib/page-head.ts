export function storePageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | NileEcosystem.com` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | NileEcosystem.com` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
