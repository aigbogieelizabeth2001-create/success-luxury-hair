import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AccountProvider } from './lib/account';
import { installBusyTracker } from './lib/busy';
import { AdminProvider } from './lib/admin';
import { CartProvider } from './lib/cart';
import './index.css';

installBusyTracker();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AccountProvider>
        <CartProvider>
          <AdminProvider>
            <App />
          </AdminProvider>
        </CartProvider>
      </AccountProvider>
    </BrowserRouter>
  </StrictMode>,
);
