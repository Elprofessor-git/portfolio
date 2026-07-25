import { useState, useEffect } from 'react';

/**
 * Retarde la propagation d'une valeur jusqu'à ce qu'elle reste stable
 * pendant `delay` ms — debounce générique typé.
 *
 * @param value  Valeur à débouncer (any type)
 * @param delay  Délai en millisecondes
 * @returns      Valeur stabilisée après le délai
 *
 * @example
 *   const debouncedSearch = useDebounce(searchInput, 400);
 *   useEffect(() => { fetchResults(debouncedSearch); }, [debouncedSearch]);
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
