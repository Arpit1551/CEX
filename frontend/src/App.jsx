import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PricesProvider } from './context/PricesContext';
import { ThemeProvider } from './context/ThemeContext';
import { TradingProvider } from './context/TradingContext';
import { AppRoutes } from './routes';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <PricesProvider>
            <TradingProvider>
              <AppRoutes />
            </TradingProvider>
          </PricesProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
