import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SignIn, SignUp } from "@clerk/react";
import { Toaster } from "@/components/ui/sonner";
import ClerkAuthProvider from "@/components/auth/ClerkAuthProvider";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Library from "@/pages/Library";
import PlantDetail from "@/pages/PlantDetail";
import LineageList from "@/pages/LineageList";
import LineageDetail from "@/pages/LineageDetail";
import MapPage from "@/pages/MapPage";
import Journal from "@/pages/Journal";
import Book from "@/pages/Book";
import Editor from "@/pages/Editor";
import About from "@/pages/About";
import Listen from "@/pages/Listen";
import { RootworksThemeProvider, useClerkReady } from "@/lib/theme";
import { RegionsProvider } from "@/lib/regions";
import Privacy from "@/pages/Privacy";

const AuthPage = ({ children }) => {
  const ready = useClerkReady();
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      {ready ? children : <p data-testid="signin-unavailable" className="text-rw-muted">Editor sign-in is unavailable right now. The library, map and journal still work.</p>}
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <RootworksThemeProvider>
      <RegionsProvider>
      <BrowserRouter>
        <ClerkAuthProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="library" element={<Library />} />
              <Route path="library/:slug" element={<PlantDetail />} />
              <Route path="lineage" element={<LineageList />} />
              <Route path="lineage/:slug" element={<LineageDetail />} />
              <Route path="map" element={<MapPage />} />
              <Route path="journal" element={<Journal />} />
              <Route path="book" element={<Book />} />
              <Route path="editor" element={<Editor />} />
              <Route path="about" element={<About />} />
              <Route path="listen/:entryId/:recId" element={<Listen />} />
              <Route path="listen/c/:token" element={<Listen />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="sign-in/*" element={<AuthPage><SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp /></AuthPage>} />
              <Route path="sign-up/*" element={<AuthPage><SignUp routing="path" path="/sign-up" signInUrl="/sign-in" /></AuthPage>} />
            </Route>
          </Routes>
          <Toaster position="bottom-right" />
        </ClerkAuthProvider>
      </BrowserRouter>
      </RegionsProvider>
      </RootworksThemeProvider>
    </div>
  );
}

export default App;
