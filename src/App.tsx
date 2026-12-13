import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/Layout';
import { Overview } from './pages/Overview';

const DataBrowser = lazy(() => import('./pages/DataBrowser').then((page) => ({ default: page.DataBrowser })));
const EvaluationPanel = lazy(() => import('./pages/EvaluationPanel').then((page) => ({ default: page.EvaluationPanel })));
const SystemPrinciples = lazy(() => import('./pages/SystemPrinciples').then((page) => ({ default: page.SystemPrinciples })));
const WorkflowCanvas = lazy(() => import('./pages/WorkflowCanvas').then((page) => ({ default: page.WorkflowCanvas })));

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
          <Suspense fallback={<p role="status" className="p-4 text-sm text-gray-500">正在加载页面…</p>}>
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/data-browser" element={<DataBrowser />} />
              <Route path="/workflow" element={<WorkflowCanvas />} />
              <Route path="/ingestion" element={<Navigate to="/workflow" replace />} />
              <Route path="/evaluation" element={<EvaluationPanel />} />
              <Route path="/mcp-query" element={<Navigate to="/workflow?mode=query" replace />} />
              <Route path="/principles" element={<SystemPrinciples />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
