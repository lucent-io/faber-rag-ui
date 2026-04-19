import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/Layout';
import { Overview } from './pages/Overview';
import { DataBrowser } from './pages/DataBrowser';
import { IngestionManager } from './pages/IngestionManager';
import { EvaluationPanel } from './pages/EvaluationPanel';
import { Query } from './pages/Query.tsx';
import { SystemPrinciples } from './pages/SystemPrinciples';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/data-browser" element={<DataBrowser />} />
            <Route path="/ingestion" element={<IngestionManager />} />
            <Route path="/evaluation" element={<EvaluationPanel />} />
            <Route path="/mcp-query" element={<Query />} />
            <Route path="/principles" element={<SystemPrinciples />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
