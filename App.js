

import { Provider as PaperProvider } from 'react-native-paper';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import Stack from './app/screens/Stack';
import { decode, encode } from 'base-64';

if (!global.btoa) { global.btoa = encode }
if (!global.atob) { global.atob = decode }

export default function App() {
  return (
    <PaperProvider>
      <NavigationContainer>
        <Stack />
      </NavigationContainer>
    </PaperProvider>
  );
}

