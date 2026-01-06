import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import LoginScreen from './LoginScreen/LoginScreen';
import RegistrationScreen from './RegistrationScreen/RegistrationScreen';
import BottomTab from './TabNavigator/BottomTab';
import AddTimeTrialScreen from './AddTimeTrialScreen/AddTimeTrialScreen';
import CreateAClubScreen from './CreateAClubScreen/CreateAClub';
import AddOfficialTimeTrialScreen from './AddOfficialTimeTrialScreen/AddOfficialTimeTrialScreen';
import DateandDistanceUnitSelectionScreen from './DateandDistanceUnitSelectionScreen/DateandDistanceUnitSelectionScreen';
import JoinClubScreen from './JoinClubScreen/JoinClubScreen';
import TimeTrialReportScreen from './TimeTrialReportScreen/TimeTrialReportScreen';
import ClubTimeTrialsScreen from './ClubTimeTrialsScreen';

const StackNav = createStackNavigator();
console.log("Stack rendering");
export default function Stack() {
  return (
    <StackNav.Navigator screenOptions={{ headerShown: false }}>
      <StackNav.Screen name="Login" component={LoginScreen} />
      <StackNav.Screen name="Registration" component={RegistrationScreen} />
      <StackNav.Screen name="Bottom" component={BottomTab} />
      <StackNav.Screen name="AddTimeTrial" component={AddTimeTrialScreen} />
      <StackNav.Screen name="CreateAClub" component={CreateAClubScreen} />
      <StackNav.Screen name="AddOfficialTimeTrial" component={AddOfficialTimeTrialScreen} />
      <StackNav.Screen name="DateandDistanceUnitSelection" component={DateandDistanceUnitSelectionScreen} />
      <StackNav.Screen name="JoinClub" component={JoinClubScreen} />
      <StackNav.Screen name="TimeTrialReport" component={TimeTrialReportScreen} />
      <StackNav.Screen name="ClubTimeTrialsScreen" component={ClubTimeTrialsScreen} />
    </StackNav.Navigator>
  );
}

