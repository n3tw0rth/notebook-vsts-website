import { type Product, site } from '../site';

// Product data (src/data/products/*.json) marks values that live in site.ts as {tokens}:
// {systems}, {download}, {price} (this plugin's launch price), {listPrice} (its normal price), {prices.all}, …
export function fill(text: string, product: Product): string {
  return text.replace(/\{([a-zA-Z.]+)\}/g, (match, key: string) => {
    if (key === 'price') return site.prices[product];
    if (key === 'listPrice') return site.listPrices[product] ?? match;
    if (key.startsWith('prices.')) return site.prices[key.slice(7) as keyof typeof site.prices] ?? match;
    const value = site[key as keyof typeof site];
    return typeof value === 'string' ? value : match;
  });
}
