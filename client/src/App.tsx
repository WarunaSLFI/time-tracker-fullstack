/**
 * The root component: sets up the shared data, the screen reader announcer,
 * routing between the views, and the common layout.
 */
import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout.tsx';
import { AnnouncerProvider } from './context/AnnouncerProvider.tsx';
import { DataProvider } from './context/DataProvider.tsx';
import { AboutView } from './views/AboutView.tsx';
import { ChartView } from './views/ChartView.tsx';
import { IntervalsView } from './views/IntervalsView.tsx';
import { NotFoundView } from './views/NotFoundView.tsx';
import { SettingsView } from './views/SettingsView.tsx';
import { SummaryView } from './views/SummaryView.tsx';
import { TagsView } from './views/TagsView.tsx';
import { TasksView } from './views/TasksView.tsx';

export default function App() {
  return (
    <AnnouncerProvider>
      <DataProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route index element={<TasksView />} />
              <Route path="tags" element={<TagsView />} />
              <Route path="summary" element={<SummaryView />} />
              <Route path="intervals" element={<IntervalsView />} />
              <Route path="chart" element={<ChartView />} />
              <Route path="settings" element={<SettingsView />} />
              <Route path="about" element={<AboutView />} />
              <Route path="*" element={<NotFoundView />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </DataProvider>
    </AnnouncerProvider>
  );
}
