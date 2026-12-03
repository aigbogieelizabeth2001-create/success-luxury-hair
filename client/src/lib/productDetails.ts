// Sample detail content for the product page. Replace with real descriptions, photos and reviews.
import type { Product } from './data';

export type Review = { name: string; rating: number; text: string };
export type ProductDetail = {
  description: string;
  lengths: number[];
  colors: string[];
  specs: Record<string, string>;
  reviews: Review[];
};

const WIG_LENGTHS = [12, 14, 16, 18, 20, 22, 24, 26, 28, 30];
const COLOURS = ['Natural black', 'Dark brown', 'Honey blonde', 'Burgundy'];

const SAMPLE_REVIEWS: Review[] = [
  { name: 'Sample customer', rating: 5, text: 'Sample review text. Replace with real customer reviews.' },
  { name: 'Sample customer', rating: 4, text: 'Another sample review. The lace blends well and the hair is soft.' },
];

export function detailFor(product: Product): ProductDetail {
  const isWig = /wig|closure|frontal|bundle|extension/i.test(product.category + ' ' + product.name);
  return {
    description: `${product.name} in ${product.texture ?? 'a flexible texture'}. Sample description: replace with the real product story, care notes and fit information.`,
    lengths: isWig ? WIG_LENGTHS : [],
    colors: isWig ? COLOURS : [],
    specs: {
      Texture: product.texture ?? 'Not applicable',
      Category: product.category,
      Stock: product.stock > 0 ? `${product.stock} available` : 'Currently unavailable',
    },
    reviews: SAMPLE_REVIEWS,
  };
}
