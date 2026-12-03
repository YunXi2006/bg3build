import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';

// 各頁分開打包，進入該頁才下載；首頁直接打包以免首屏多一次請求
const ClassList = lazy(() => import('./pages/ClassList'));
const ClassDetail = lazy(() => import('./pages/ClassDetail'));
const RaceList = lazy(() => import('./pages/RaceList'));
const RaceDetail = lazy(() => import('./pages/RaceDetail'));
const SkillsPage = lazy(() => import('./pages/SkillsPage'));
const SpellList = lazy(() => import('./pages/SpellList'));
const Builder = lazy(() => import('./pages/Builder'));
const FeatList = lazy(() => import('./pages/FeatList'));
const WeaponList = lazy(() => import('./pages/WeaponList'));

function Loading() {
  return <p className="py-16 text-center text-sm text-zinc-500">載入中…</p>;
}

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/classes" element={<ClassList />} />
          <Route path="/classes/:id" element={<ClassDetail />} />
          <Route path="/races" element={<RaceList />} />
          <Route path="/races/:id" element={<RaceDetail />} />
          <Route path="/spells" element={<SpellList />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/feats" element={<FeatList />} />
          <Route path="/weapons" element={<WeaponList />} />
          <Route path="/builder" element={<Builder />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
