import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './app/store.js';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { AppRouter } from './routes/AppRouter.jsx';

export function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </Provider>
    </ErrorBoundary>
  );
}

export default App;
