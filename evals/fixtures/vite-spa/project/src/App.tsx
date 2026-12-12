import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import NavBar from "@/components/NavBar";
import ErrorBoundary from "@/components/ErrorBoundary";
import Onboarding from "@/pages/Onboarding";
import Priorities from "@/pages/Priorities";
import Reports from "@/pages/Reports";
import NotFound from "@/pages/NotFound";

const App = () => (
  <BrowserRouter>
    <NavBar />
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<Navigate to="/onboarding" replace />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/priorities" element={<Priorities />} />
        <Route path="/reports" element={<Reports />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </ErrorBoundary>
    <Toaster />
  </BrowserRouter>
);

export default App;
