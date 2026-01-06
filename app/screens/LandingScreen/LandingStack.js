import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import LandingScreen from './LandingScreen';

import AddTimeTrialScreen from '../AddTimeTrialScreen/AddTimeTrialScreen';
import CreateAClubScreen from '../CreateAClubScreen/CreateAClub';
import JoinClubScreen from '../JoinClubScreen/JoinClubScreen';
import TimeTrialReportScreen from '../TimeTrialReportScreen/TimeTrialReportScreen';
import ClubManagementScreen from '../ClubManagementScreen';

const Stack = createStackNavigator();

export default function LandingStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="LandingHome" component={LandingScreen} />
      <Stack.Screen name="AddTimeTrial" component={AddTimeTrialScreen} />
      <Stack.Screen name="CreateAClub" component={CreateAClubScreen} />
      <Stack.Screen name="JoinClub" component={JoinClubScreen} />
      <Stack.Screen name="TimeTrialReport" component={TimeTrialReportScreen} />
      <Stack.Screen name="ClubManagement" component={ClubManagementScreen} />
    </Stack.Navigator>
  );
}
