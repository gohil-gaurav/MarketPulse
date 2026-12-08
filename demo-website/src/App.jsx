import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { VisitorProvider } from '@/context/VisitorContext';
import DemoLayout from '@/layouts/DemoLayout';
import HomePage from '@/pages/HomePage';
import ProductPage from '@/pages/ProductPage';
import PricingPage from '@/pages/PricingPage';
import AboutPage from '@/pages/AboutPage';
import ContactPage from '@/pages/ContactPage';
import NotFoundPage from '@/pages/NotFoundPage';

export function App() {
  return (
    <BrowserRouter>
      <VisitorProvider>
        <Routes>
          <Route element={<DemoLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/product" element={<ProductPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </VisitorProvider>
    </BrowserRouter>
  );
}

export default App;
