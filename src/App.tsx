import { useEffect } from 'react';
import { useApp } from './store';
import { Stage } from './three/Stage';
import { SandDrift } from './components/SandDrift';
import { TopBar } from './components/TopBar';
import { Landing } from './components/Landing';
import { Detect } from './components/Detect';
import { TwinHud, DayNightToggle } from './components/TwinHud';
import { Tooltip } from './components/Tooltip';
import { Control } from './components/Control';
import { SidePanel } from './components/SidePanel';
import { Insights } from './components/Insights';
import { Toast, Caption } from './components/Overlays';
import { Banner } from './components/Banner';
import { Hardware } from './components/Hardware';
import { AiPlan } from './components/AiPlan';
import { AiThinking } from './components/AiThinking';

export default function App() {
  const screen = useApp(s => s.screen);
  const lang = useApp(s => s.lang);
  const demo = useApp(s => s.demo);
  const sideOn = useApp(s => s.selZone > 0);

  useEffect(() => {
    document.body.dataset.screen = screen;
  }, [screen]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  useEffect(() => {
    document.body.classList.toggle('demo', demo);
  }, [demo]);
  useEffect(() => {
    document.body.classList.toggle('side-on', sideOn);
  }, [sideOn]);

  return (
    <>
      <Stage />
      <SandDrift />
      <div id="sadu" />
      <TopBar />
      <Landing />
      <Detect />
      <TwinHud />
      <DayNightToggle />
      <Tooltip />
      <Control />
      <SidePanel />
      <Insights />
      <Hardware />
      <Toast />
      <Caption />
      <Banner />
      <AiPlan />
      <AiThinking />
    </>
  );
}
