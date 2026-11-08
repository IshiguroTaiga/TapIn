import { useEffect } from 'react';
import PrototypeNav from './components/PrototypeNav';
import { Toast } from './components/ui';
import { go, ROUTES, useRoute } from './router';
import BlockedScreen from './screens/BlockedScreen';
import CheckInScreen from './screens/CheckInScreen';
import GeofenceConfigScreen from './screens/GeofenceConfigScreen';
import IdVerificationScreen from './screens/IdVerificationScreen';
import LoginScreen from './screens/LoginScreen';
import ReportsScreen from './screens/ReportsScreen';
import { useStore } from './store';

const STUDENT_ONLY = [ROUTES.checkIn, ROUTES.blocked, ROUTES.verify];

export default function App() {
  const route = useRoute();
  const { student, toast } = useStore();
  const needsLogin = STUDENT_ONLY.includes(route) && !student;

  useEffect(() => {
    if (needsLogin) go(ROUTES.login);
  }, [needsLogin]);

  let screen;
  if (needsLogin) screen = null;
  else if (route === ROUTES.checkIn) screen = <CheckInScreen />;
  else if (route === ROUTES.blocked) screen = <BlockedScreen />;
  else if (route === ROUTES.verify) screen = <IdVerificationScreen />;
  else if (route === ROUTES.geofence) screen = <GeofenceConfigScreen route={route} />;
  else if (route === ROUTES.reports) screen = <ReportsScreen route={route} />;
  else screen = <LoginScreen />;

  return (
    <>
      {screen}
      <Toast toast={toast} />
      <PrototypeNav route={route} />
    </>
  );
}
