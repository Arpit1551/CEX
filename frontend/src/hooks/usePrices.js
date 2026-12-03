import { useContext } from 'react';
import { PricesContext } from '../context/PricesContext';

export function usePrices() {
  const ctx = useContext(PricesContext);
  if (!ctx) {
    throw new Error('usePrices must be used inside a PricesProvider');
  }
  return ctx;
}
