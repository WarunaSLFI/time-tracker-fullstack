/**
 * The root component: sets up the shared data, the screen reader announcer,
 * routing between the views, and the common layout.
 */
import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout.jsx';
import { AnnouncerProvider } from './context/AnnouncerProvider.jsx';
import { DataProvider } from './context/DataProvider.jsx';
import { AboutView } from './views/AboutView.jsx';
import { ChartView } from './views/ChartView.jsx';
import { IntervalsView } from './views/IntervalsView.jsx';
import { NotFoundView } from './views/NotFoundView.jsx';
import { SettingsView } from './views/SettingsView.jsx';
import { SummaryView } from './views/SummaryView.jsx';
import { TagsView } from './views/TagsView.jsx';
import { TasksView } from './views/TasksView.jsx';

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
