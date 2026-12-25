import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes';
import { ToastHost } from '../shared/components/ToastHost';

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <ToastHost />
    </BrowserRouter>
  );
}
