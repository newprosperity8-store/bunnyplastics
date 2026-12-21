import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import { createCatalog, type Catalog, type CatalogData } from '../lib/catalog';

const CatalogContext = createContext<Catalog | undefined>(undefined);

export function CatalogProvider({ data, children }: { data: CatalogData; children: ReactNode }) {
  const catalog = useMemo(() => createCatalog(data), [data]);
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (catalog === undefined) {
    throw new Error('useCatalog must be used within a CatalogProvider');
  }
  return catalog;
}
