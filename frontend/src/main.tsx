import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, Navigate, useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { Landing } from './pages/Landing.js';
import { Auth } from './pages/Auth.js';
import { Dashboard } from './pages/Dashboard.js';
import { ProfilePage } from './pages/ProfilePage.js';
import { Builder } from './pages/Builder.js';
import { AiBuilder } from './pages/AiBuilder.js';
import { Editor } from './pages/Editor.js';
import { Resumes } from './pages/Resumes.js';
import { Support } from './pages/Support.js';
import { ForgotPassword } from './pages/ForgotPassword.js';
import { Templates } from './pages/Templates.js';

import './styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function EditorRoute() { const { id } = useParams(); return <Editor key={id} />; }

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth />} />
      <Route path="/signup" element={<Auth signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/builder" element={<Builder />} />
      <Route path="/ai" element={<AiBuilder />} />
      <Route path="/editor/:id" element={<EditorRoute />} />
      <Route path="/resumes" element={<Resumes />} />
      <Route path="/templates" element={<Templates />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/support" element={<Support />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
