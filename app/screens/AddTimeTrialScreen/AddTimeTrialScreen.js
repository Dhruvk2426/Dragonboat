import React, { useState, useEffect, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextInput as PaperTextInput, Menu, Divider, Button as PaperButton } from 'react-native-paper';

import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';
import { doc, collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { Picker } from '@react-native-picker/picker';


export default function AddTimeTrialScreen({ navigation }) {
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      headerLeft: () => (
        <TouchableOpacity onPress={() => navigation.reset({
          index: 0,
          routes: [
            { name: 'Bottom', params: { screen: 'Landing' } },
          ],
        })} style={{ marginLeft: 16 }}>
          <Text style={{ fontSize: 28 }}>←</Text>
        </TouchableOpacity>
      ),
      title: 'Add Time Trial',
    });
  }, [navigation]);

  // Utility function to format time strings like "1:2:3" to "01:02:03"
  const formatTime = (timeString) => {
  if (!timeString || typeof timeString !== 'string') return '--:--:--';
  const parts = timeString.split(':').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return '--:--:--';
  const [hours, minutes, seconds] = parts;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

  // Utility function to format date strings (ISO or timestamp) to MM/DD/YYYY
  const formatDate = (dateString) => {
  const date = new Date(dateString);
  return `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}/${date.getFullYear()}`;
};

  // State and logic from TimeTrialReportScreen
  const [timeTrials, setTimeTrials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paddlingSide, setPaddlingSide] = useState('');
  const [paddlingSideMenuVisible, setPaddlingSideMenuVisible] = useState(false);
  const [boatType, setBoatType] = useState('');
  const [boatTypeMenuVisible, setBoatTypeMenuVisible] = useState(false);
  const [distance, setDistance] = useState('');
  const [distanceMenuVisible, setDistanceMenuVisible] = useState(false);
  const [customDistance, setCustomDistance] = useState('');
  const [customDistanceUnit, setCustomDistanceUnit] = useState('meters');
  const [customDistanceError, setCustomDistanceError] = useState('');
  const [trialTime, setTrialTime] = useState('');
  const [trialDate, setTrialDate] = useState('');
  const [trialDateError, setTrialDateError] = useState('');
  const [trialTimeError, setTrialTimeError] = useState('');
  const [showValidation, setShowValidation] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Always show these distance options
  const fixedDistances = [
    { label: '100m', value: '100 meters' },
    { label: '200m', value: '200 meters' },
    { label: '250m', value: '250 meters' },
    { label: '400m', value: '400 meters' },
    { label: '500m', value: '500 meters' },
    { label: '1000m', value: '1000 meters' },
    { label: '2000m', value: '2000 meters' },
    { label: 'Custom...', value: 'custom' },
  ];

  // Fetch time trials from Firestore
  const fetchTimeTrials = async () => {
    try {
      setLoading(true);
      const user = FIREBASE_AUTH.currentUser;
      if (!user) {
        Alert.alert('Not Logged In', 'Please log in to view your time trials.');
        setLoading(false);
        return;
      }

      const userDocRef = doc(FIREBASE_DB, 'Users', user.email);
      const timeTrialsCollection = collection(userDocRef, 'timeTrials');
      const timeTrialsSnapshot = await getDocs(timeTrialsCollection);

      if (timeTrialsSnapshot.empty) {
        setTimeTrials([]);
        setLoading(false);
        return;
      }

      const timeTrialsList = timeTrialsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));

      setTimeTrials(timeTrialsList);
    } catch (err) {
      console.error('Error fetching time trials:', err);
      setError('Failed to load time trials.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeTrials();
  }, []);

  // Define how each item in the FlatList is rendered
  const renderItem = ({ item }) => (
    <View style={styles.itemContainer}>
      <Text>{item.distance} {item.distanceUnit} - {formatTime(item.time)}</Text>
      <Text>{formatDate(item.date)}</Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#0000ff" />
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={styles.container}>
          <Text>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Determine if all dropdowns and time are selected (distance must not be empty, and if 'custom', customDistance must be filled)
  const isAllFieldsFilled =
    paddlingSide &&
    boatType &&
    distance &&
    (distance !== 'custom' || (distance === 'custom' && customDistance.trim() !== '' && !customDistanceError)) &&
    trialTime.trim() !== '' &&
    trialDate.trim() !== '';

  const validateDateAndTime = () => {
    // Date validation
    let dateError = '';
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(trialDate)) {
      dateError = 'Date must be in MM/DD/YYYY format';
    } else {
      const [month, day, year] = trialDate.split('/').map(Number);
      const dateObj = new Date(year, month - 1, day);
      const now = new Date();
      if (
        dateObj.getFullYear() !== year ||
        dateObj.getMonth() !== month - 1 ||
        dateObj.getDate() !== day
      ) {
        dateError = 'Invalid date';
      } else if (year < 1900) {
        dateError = 'Year must be 1900 or later';
      } else if (dateObj > now) {
        dateError = 'Date cannot be in the future';
      }
    }
    setTrialDateError(dateError);

    // Time validation
    let timeError = '';
    if (!/^([0-1]?\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(trialTime)) {
      timeError = 'Time must be in hh:mm:ss (24-hour) format';
    }
    setTrialTimeError(timeError);

    return !dateError && !timeError;
  };

  return (

    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          {showSuccess ? (
            <View style={styles.successContainer}>
              <Text style={styles.successText}>Time trial added!</Text>
            </View>
          ) : (
            <View style={{ backgroundColor: 'white', padding: 20, margin: 10, borderRadius: 8 }}>
              <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>Add Time Trial</Text>
              <View style={{ marginBottom: 12 }}>
                <Menu
                  visible={paddlingSideMenuVisible}
                  onDismiss={() => setPaddlingSideMenuVisible(false)}
                  anchor={
                    <TouchableOpacity
                      style={styles.dropdown}
                      onPress={() => setPaddlingSideMenuVisible(true)}
                    >
                      <Text style={{ color: paddlingSide ? 'black' : '#888' }}>
                        {paddlingSide ?
                          (paddlingSide.charAt(0).toUpperCase() + paddlingSide.slice(1)) :
                          'Select Paddling Side'}
                      </Text>
                    </TouchableOpacity>
                  }
                >
                  <Menu.Item onPress={() => { setPaddlingSide('left'); setPaddlingSideMenuVisible(false); }} title="Left" />
                  <Menu.Item onPress={() => { setPaddlingSide('right'); setPaddlingSideMenuVisible(false); }} title="Right" />
                  <Menu.Item onPress={() => { setPaddlingSide('both'); setPaddlingSideMenuVisible(false); }} title="Both" />
                </Menu>
              </View>

              <View style={{ marginBottom: 12 }}>
                <Menu
                  visible={boatTypeMenuVisible}
                  onDismiss={() => setBoatTypeMenuVisible(false)}
                  anchor={
                    <TouchableOpacity
                      style={styles.dropdown}
                      onPress={() => setBoatTypeMenuVisible(true)}
                    >
                      <Text style={{ color: boatType ? 'black' : '#888' }}>
                        {boatType ? boatType : 'Select Boat Type'}
                      </Text>
                    </TouchableOpacity>
                  }
                >
                  <Menu.Item onPress={() => { setBoatType('OC1'); setBoatTypeMenuVisible(false); }} title="OC1" />
                  <Menu.Item onPress={() => { setBoatType('OC2'); setBoatTypeMenuVisible(false); }} title="OC2" />
                  <Menu.Item onPress={() => { setBoatType('V1'); setBoatTypeMenuVisible(false); }} title="V1" />
                  <Menu.Item onPress={() => { setBoatType('Perg'); setBoatTypeMenuVisible(false); }} title="Perg" />
                </Menu>
              </View>

              <View style={{ marginBottom: 12 }}>
                <Menu
                  visible={distanceMenuVisible}
                  onDismiss={() => setDistanceMenuVisible(false)}
                  anchor={
                    <TouchableOpacity
                      style={styles.dropdown}
                      onPress={() => setDistanceMenuVisible(true)}
                    >
                      <Text style={{ color: distance ? 'black' : '#888' }}>
                        {distance ?
                          (fixedDistances.find(d => d.value === distance)?.label || distance) :
                          'Select Distance'}
                      </Text>
                    </TouchableOpacity>
                  }
                >
                  {fixedDistances.map((dist, index) => (
                    <Menu.Item
                      key={index}
                      onPress={() => { setDistance(dist.value); setDistanceMenuVisible(false); }}
                      title={dist.label}
                    />
                  ))}
                </Menu>
              </View>

              {distance === 'custom' && (
                <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                  <PaperTextInput
                    label="Distance"
                    value={customDistance}
                    onChangeText={text => {
                      if (/^\d*$/.test(text)) {
                        setCustomDistance(text);
                        setCustomDistanceError('');
                      } else {
                        setCustomDistance(text);
                        setCustomDistanceError('Please enter a valid number');
                      }
                    }}
                    style={{ flex: 1, marginRight: 8 }}
                    keyboardType="numeric"
                  />
                  <View style={{ flex: 1, justifyContent: 'center' }}>
                    <Picker
                      selectedValue={customDistanceUnit}
                      onValueChange={setCustomDistanceUnit}
                      style={{ height: 50 }}
                    >
                      <Picker.Item label="meters" value="meters" />
                      <Picker.Item label="miles" value="miles" />
                    </Picker>
                  </View>
                </View>
              )}
              {customDistanceError ? (
                <Text style={{ color: 'red', marginBottom: 8 }}>{customDistanceError}</Text>
              ) : null}

              <PaperTextInput
                label="Date (MM/DD/YYYY)"
                value={trialDate}
                onChangeText={text => {
                  setTrialDate(text);
                  setShowValidation(false);
                  setTrialDateError('');
                }}
                style={{ marginBottom: 8 }}
              />
              {showValidation && trialDateError ? (
                <Text style={{ color: 'red', marginBottom: 8 }}>{trialDateError}</Text>
              ) : null}
              <PaperTextInput
                label="Time (hh:mm:ss)"
                value={trialTime}
                onChangeText={text => {
                  setTrialTime(text);
                  setShowValidation(false);
                  setTrialTimeError('');
                }}
                style={{ marginBottom: 8 }}
              />
              {showValidation && trialTimeError ? (
                <Text style={{ color: 'red', marginBottom: 8 }}>{trialTimeError}</Text>
              ) : null}

              {isAllFieldsFilled && (
                <PaperButton
                  mode="contained"
                  onPress={async () => {
                    setShowValidation(true);
                    if (!validateDateAndTime()) {
                      return;
                    }
                    try {
                      const user = FIREBASE_AUTH.currentUser;
                      if (!user) {
                        Alert.alert('Not Logged In', 'Please log in to add a time trial.');
                        return;
                      }
                      const userDocRef = doc(FIREBASE_DB, 'Users', user.email);
                      const timeTrialsCollection = collection(userDocRef, 'timeTrials');

                      // Parse distance and unit
                      let distanceValue = distance;
                      let distanceUnit = '';
                      if (distance === 'custom') {
                        distanceValue = customDistance.trim();
                        distanceUnit = customDistanceUnit;
                      } else {
                        const match = distance.match(/^(\d+(?:\.\d+)?)\s*(\w+)?$/);
                        if (match) {
                          distanceValue = match[1];
                          distanceUnit = match[2] || '';
                        }
                      }

                      // Use entered date or default to today
                      let dateToStore = trialDate.trim();
                      if (!dateToStore) {
                        const today = new Date();
                        dateToStore = today.toISOString().slice(0, 10);
                      } else {
                        const [month, day, year] = dateToStore.split('/');
                        dateToStore = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                      }

                      await addDoc(timeTrialsCollection, {
                        paddlingSide,
                        boatType,
                        distance: distanceValue,
                        distanceUnit,
                        time: trialTime,
                        date: dateToStore,
                        createdAt: serverTimestamp(),
                      });

                      setPaddlingSide('');
                      setBoatType('');
                      setDistance('');
                      setCustomDistance('');
                      setTrialTime('');
                      setTrialDate('');
                      setCustomDistanceUnit('meters');
                      setCustomDistanceError('');
                      setTrialDateError('');
                      setTrialTimeError('');
                      setShowValidation(false);

                      setShowSuccess(true);
                      setTimeout(() => setShowSuccess(false), 2000);
                    } catch (err) {
                      console.error('Error adding time trial:', err);
                      Alert.alert('Error', 'Failed to add time trial.');
                    }
                  }}
                  style={{ marginTop: 8, borderRadius: 6, paddingVertical: 2 }}
                  labelStyle={{ fontSize: 16 }}
                  buttonColor="#007AFF"
                >
                  Add
                </PaperButton>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16
  },
  dropdownContainer: {
    marginBottom: 20
  },
  picker: {
    height: 50,
    marginBottom: 10
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 8,
    marginTop: 10,
    borderRadius: 4
  },
  dropdown: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    padding: 12,
    marginBottom: 0,
    backgroundColor: '#fafafa'
  },
  loader: {
    flex: 1,
    justifyContent: 'center'
  },
  itemContainer: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#eee'
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  successText: {
    fontSize: 20,
    color: 'green',
    fontWeight: 'bold'
  }
});
