import "@/App.css";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { useTheme } from "@/context/ThemeContext";
import Layout from "@/components/Layout";

// Lazy-loaded pages
const Home = lazy(() => import("@/pages/Home"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const CommandExplorer = lazy(() => import("@/pages/CommandExplorer"));
const Playground = lazy(() => import("@/pages/Playground"));
const Troubleshooter = lazy(() => import("@/pages/Troubleshooter"));
const Bookmarks = lazy(() => import("@/pages/Bookmarks"));
const Profile = lazy(() => import("@/pages/Profile"));
const Feedback = lazy(() => import("@/pages/Feedback"));
const ErrorFinder = lazy(() => import("@/pages/ErrorFinder"));
const Chatbot = lazy(() => import("@/pages/Chatbot"));
const CheatSheet = lazy(() => import("@/pages/CheatSheet"));
const GitQuest = lazy(() => import("@/pages/GitQuest"));
const NotFound = lazy(() => import("@/pages/NotFound"));

function App() {
  const { theme } = useTheme();

  return (
    <div className="App">
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-current mx-auto mb-4"></div>
                  <p>Loading page...</p>
                </div>
              </div>
            }
          >
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="commands" element={<CommandExplorer />} />
                <Route path="playground" element={<Playground />} />
                <Route path="troubleshooter" element={<Troubleshooter />} />

                <Route path="gitquest" element={<GitQuest />} />
                <Route path="gitquest/:gameId" element={<GitQuest />} />
                <Route path="gitquest/:gameId/:levelId" element={<GitQuest />} />

                <Route path="bookmarks" element={<Bookmarks />} />
                <Route path="profile" element={<Profile />} />
                <Route path="feedback" element={<Feedback />} />
                <Route path="errors" element={<ErrorFinder />} />
                <Route path="chatbot" element={<Chatbot />} />
                <Route path="cheatsheet" element={<CheatSheet />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>

          <Toaster
            position="bottom-right"
            theme={theme}
            richColors
            closeButton
          />
        </BrowserRouter>
      </MotionConfig>
    </div>
  );
}

export default App;