import { queryOptions } from "@tanstack/react-query";
import {
  getAnnouncements,
  getHomeData,
  getInvestmentCatalog,
  getPresaleData,
  getRegistry,
  getTokenData,
} from "@/design-system/nile-ecosystem-hub-4e3982/lib/public-data.functions";

export const homeQuery = queryOptions({ queryKey: ["public", "home"], queryFn: () => getHomeData() });
export const tokenQuery = queryOptions({ queryKey: ["public", "token"], queryFn: () => getTokenData() });
export const presaleQuery = queryOptions({ queryKey: ["public", "presale"], queryFn: () => getPresaleData() });
export const newsQuery = queryOptions({ queryKey: ["public", "news"], queryFn: () => getAnnouncements() });
export const registryQuery = queryOptions({ queryKey: ["public", "registry"], queryFn: () => getRegistry() });
export const investmentCatalogQuery = queryOptions({ queryKey: ["public", "investment-catalog"], queryFn: () => getInvestmentCatalog() });
