import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { BagPage } from './pages/BagPage';
import { BookPage } from './pages/BookPage';
import { HomePage } from './pages/HomePage';
import { InfoPage } from './pages/InfoPage';
import { ProductPage } from './pages/ProductPage';
import { ShopPage } from './pages/ShopPage';
import { TrackPage } from './pages/TrackPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="shop" element={<ShopPage />} />
        <Route path="product/:id" element={<ProductPage />} />
        <Route path="book" element={<BookPage />} />
        <Route path="bag" element={<BagPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="track" element={<TrackPage />} />
        <Route path=":slug" element={<InfoPage />} />
        <Route path="*" element={<section className="mx-auto max-w-2xl px-4 py-24 text-center"><h1 className="text-5xl">Page not found</h1></section>} />
      </Route>
    </Routes>
  );
}
