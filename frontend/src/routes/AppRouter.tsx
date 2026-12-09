import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { AnalyticsPage } from '../pages/AnalyticsPage';
import { ArchitecturePage } from '../pages/ArchitecturePage';
import { AssistantPage } from '../pages/AssistantPage';
import { CloudsPage } from '../pages/CloudsPage';
import { FilesPage } from '../pages/FilesPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { OverviewPage } from '../pages/OverviewPage';

export function AppRouter() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/files" element={<FilesPage />} />
        <Route path="/clouds" element={<CloudsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/ai" element={<AssistantPage />} />
        <Route path="/architecture" element={<ArchitecturePage />} />
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </MainLayout>
  );
}
