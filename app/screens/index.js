export { default as LoginScreen } from './LoginScreen/LoginScreen'
export { default as HomeScreen } from './HomeScreen/HomeScreen'
export { default as RegistrationScreen } from './RegistrationScreen/RegistrationScreen'
export { default as LandingScreen } from './LandingScreen/LandingScreen'
export { default as SettingsScreen } from './SettingsScreen/SettingsScreen'
export { default as AddTimeTrialScreen } from './AddTimeTrialScreen/AddTimeTrialScreen'
export { default as AddOfficialTimeTrialScreen } from './AddOfficialTimeTrialScreen/AddTimeTrialScreen'
export { default as DateandDistanceUnitSelectionScreen } from './DateandDistanceUnitSelectionScreen/DateandDistanceUnitSelectionScreen'
export { default as JoinClubScreen } from './JoinClubScreen/JoinClubScreen'
export { default as TimeTrialReportScreen } from './TimeTrialReportScreen/TimeTrialReportScreen'

import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);
