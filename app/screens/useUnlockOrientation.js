import { useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';

export default function useUnlockOrientation() {
  useEffect(() => {
    let isMounted = true;
    if (isMounted) {
      ScreenOrientation.unlockAsync();
    }
    return () => {
      isMounted = false;
    };
  }, []);
}
