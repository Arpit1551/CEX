import { useContext } from 'react';
import { TradingContext } from '../context/TradingContext';

export function useTrading() {
  const ctx = useContext(TradingContext);
  if (!ctx) {
    throw new Error('useTrading must be used inside a TradingProvider');
  }
  return ctx;
}
