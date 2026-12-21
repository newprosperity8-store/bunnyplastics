export interface Category {
  id: string;
  name: string;
  /** Extra words buyers search with, including Filipino terms. */
  keywords: string[];
}

export const ALL_CATEGORIES: Category[] = [
  { id: 'storage-box', name: 'Storage Box', keywords: ['boxes', 'container', 'organizer', 'kahon', 'lalagyan'] },
  { id: 'chairs', name: 'Chairs', keywords: ['stools', 'seat', 'monobloc', 'upuan', 'silya', 'bangko'] },
  { id: 'dish-cabinets', name: 'Dish Cabinets', keywords: ['rack', 'organizer', 'kitchen', 'kusina', 'platera', 'pinggan'] },
  { id: 'drawers', name: 'Drawers & Cabinets', keywords: ['wardrobe', 'closet', 'aparador', 'kabinet', 'durabox'] },
  { id: 'tables', name: 'Tables', keywords: ['dining', 'mesa', 'lamesa'] },
  { id: 'basins', name: 'Basins', keywords: ['palanggana', 'batya'] },
  { id: 'others', name: 'Others', keywords: [] },
];
