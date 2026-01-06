import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, ScrollView, Alert, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FIREBASE_DB } from '../firebase/config';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Modal as RNModal, TextInput as PaperTextInput, Button, Menu, Divider } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function ClubTimeTrialsScreen({ route, navigation }) {
  const { clubId, clubName } = route.params;
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editTrial, setEditTrial] = useState(null);
  const [editFields, setEditFields] = useState({ date: '', boatType: '', distance: '', distanceUnit: '', time: '', paddlingSide: '' });
  const [boatTypeMenuVisible, setBoatTypeMenuVisible] = useState(false);
  const [distanceUnitMenuVisible, setDistanceUnitMenuVisible] = useState(false);
  const [paddlingSideMenuVisible, setPaddlingSideMenuVisible] = useState(false);
  // Filters
  const [filterPaddler, setFilterPaddler] = useState('');
  const [filterBoatType, setFilterBoatType] = useState('');
  const [filterDistance, setFilterDistance] = useState('');
  const [filterPaddlingSide, setFilterPaddlingSide] = useState('');
  // Remove time filter
  const [filterDateStart, setFilterDateStart] = useState('');
  const [filterDateEnd, setFilterDateEnd] = useState('');
  // Dropdowns for filters
  const [paddlerMenuVisible, setPaddlerMenuVisible] = useState(false);
  const [boatTypeFilterMenuVisible, setBoatTypeFilterMenuVisible] = useState(false);
  const [distanceFilterMenuVisible, setDistanceFilterMenuVisible] = useState(false);
  const [paddlingSideFilterMenuVisible, setPaddlingSideFilterMenuVisible] = useState(false);
  // Date picker state
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  // Boat type options (should match Add Time Trial screen)
  const boatTypeOptions = [ 'OC1', 'OC2', 'V1', 'Perg' ];
  const distanceUnitOptions = ['meters', 'miles'];
  const paddlingSideOptions = ['Left', 'Right', 'Both'];
  const [editError, setEditError] = useState('');
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch all members
        const membersSubRef = collection(FIREBASE_DB, 'Clubs', clubId, 'members');
        const membersSnap = await getDocs(membersSubRef);
        const members = membersSnap.docs.map(docSnap => ({
          email: docSnap.data().email,
          fullName: docSnap.data().fullname || docSnap.data().fullName || docSnap.data().name || docSnap.data().email,
        }));
        // For each member, fetch their official time trials for this club
        let allTrials = [];
        for (const member of members) {
          const userDocRef = doc(FIREBASE_DB, 'Users', member.email);
          const ttCollection = collection(userDocRef, 'timeTrials');
          const ttSnap = await getDocs(ttCollection);
          const trials = ttSnap.docs
            .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
            .filter(trial => trial.isOfficial === true && trial.clubId === clubId)
            .map(trial => ({ ...trial, paddlerName: member.fullName, paddlerEmail: member.email }));
          allTrials = allTrials.concat(trials);
        }
        setData(allTrials);
      } catch (e) {
        setError('Failed to fetch time trials.');
      }
      setLoading(false);
    };
    fetchData();
  }, [clubId]);

  // Filtering and sorting logic
  function parseDateMMDDYYYY(dateStr) {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) return null;
    const [mm, dd, yyyy] = dateStr.split('/').map(Number);
    return new Date(yyyy, mm - 1, dd);
  }

  // Get unique paddler names in the table
  const paddlerOptions = Array.from(new Set(data.map(d => d.paddlerName))).sort();
  // Get unique distances in the table (with unit)
  const distanceOptions = Array.from(new Set(data.map(d => `${d.distance} ${d.distanceUnit}`))).sort((a, b) => {
    // Try to sort numerically if possible
    const aNum = parseFloat(a);
    const bNum = parseFloat(b);
    if (!isNaN(aNum) && !isNaN(bNum)) return aNum - bNum;
    return a.localeCompare(b);
  });

  // Apply filters
  let filteredData = data.filter(row => {
    if (filterPaddler && row.paddlerName !== filterPaddler) return false;
    if (filterBoatType && row.boatType !== filterBoatType) return false;
    if (filterDistance && (`${row.distance} ${row.distanceUnit}`) !== filterDistance) return false;
    if (filterPaddlingSide && row.paddlingSide !== filterPaddlingSide) return false;
    // Date range filter
    if (filterDateStart) {
      const rowDate = parseDateMMDDYYYY(row.date);
      const startDate = parseDateMMDDYYYY(filterDateStart);
      if (!rowDate || !startDate || rowDate < startDate) return false;
    }
    if (filterDateEnd) {
      const rowDate = parseDateMMDDYYYY(row.date);
      const endDate = parseDateMMDDYYYY(filterDateEnd);
      if (!rowDate || !endDate || rowDate > endDate) return false;
    }
    return true;
  });

  // Sort: by date (desc), then by time (asc), then by paddler name (asc)
  filteredData.sort((a, b) => {
    // Date descending
    const dateA = parseDateMMDDYYYY(a.date);
    const dateB = parseDateMMDDYYYY(b.date);
    if (dateA && dateB) {
      if (dateA > dateB) return -1;
      if (dateA < dateB) return 1;
    }
    // Time ascending (hh:mm:ss)
    if (a.time && b.time) {
      if (a.time < b.time) return -1;
      if (a.time > b.time) return 1;
    }
    // Name ascending
    return a.paddlerName.localeCompare(b.paddlerName);
  });

function openEditModal(trial) {
  // Reconstruct time string from hours, minutes, seconds if present
  let timeString = '';
  if (
    typeof trial.hours === 'number' &&
    typeof trial.minutes === 'number' &&
    typeof trial.seconds === 'number'
  ) {
    const pad = n => n.toString().padStart(2, '0');
    timeString = `${pad(trial.hours)}:${pad(trial.minutes)}:${pad(trial.seconds)}`;
  } else if (trial.time) {
    timeString = trial.time;
  }
  setEditTrial(trial);
  setEditFields({
    date: trial.date || '',
    boatType: trial.boatType || '',
    distance: String(trial.distance || ''),
    distanceUnit: trial.distanceUnit || '',
    time: timeString,
    paddlingSide: trial.paddlingSide || '',
  });
  setEditError('');
  setEditModalVisible(true);
}

  function isValidDateMMDDYYYY(dateStr) {
    // MM/DD/YYYY
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) return false;
    const [mm, dd, yyyy] = dateStr.split('/').map(Number);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 1000) return false;
    const d = new Date(yyyy, mm - 1, dd);
    return d.getMonth() + 1 === mm && d.getDate() === dd && d.getFullYear() === yyyy;
  }

  async function handleEditSave() {
    if (!editTrial) return;
    if (!editFields.date || !editFields.boatType || !editFields.distance || !editFields.distanceUnit || !editFields.time || !editFields.paddlingSide) {
      setEditError('All fields are required.');
      return;
    }
    if (!isValidDateMMDDYYYY(editFields.date)) {
      setEditError('Date must be in MM/DD/YYYY format.');
      return;
    }
    // Validate and parse time (hh:mm:ss)
    const timeMatch = editFields.time.match(/^(\d{1,2}):(\d{2}):(\d{2})$/);
    if (!timeMatch) {
      setEditError('Time must be in hh:mm:ss format.');
      return;
    }
    const hours = parseInt(timeMatch[1], 10);
    const minutes = parseInt(timeMatch[2], 10);
    const seconds = parseInt(timeMatch[3], 10);
    if (
      isNaN(hours) || isNaN(minutes) || isNaN(seconds) ||
      hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59
    ) {
      setEditError('Invalid time value.');
      return;
    }
    try {
      const trialDocRef = doc(FIREBASE_DB, 'Users', editTrial.paddlerEmail, 'timeTrials', editTrial.id);
      await updateDoc(trialDocRef, {
        date: editFields.date,
        boatType: editFields.boatType,
        distance: editFields.distance,
        distanceUnit: editFields.distanceUnit,
        time: editFields.time,
        hours,
        minutes,
        seconds,
        paddlingSide: editFields.paddlingSide,
      });
      setData(prev => prev.map(t =>
        t.id === editTrial.id && t.paddlerEmail === editTrial.paddlerEmail
          ? { ...t, ...editFields, hours, minutes, seconds }
          : t
      ));
      setEditModalVisible(false);
    } catch (e) {
      setEditError('Failed to update time trial.');
    }
  }

  async function handleEditDelete() {
    if (!editTrial) return;
    try {
      const trialDocRef = doc(FIREBASE_DB, 'Users', editTrial.paddlerEmail, 'timeTrials', editTrial.id);
      await deleteDoc(trialDocRef);
      setData(prev => prev.filter(t => !(t.id === editTrial.id && t.paddlerEmail === editTrial.paddlerEmail)));
      setEditModalVisible(false);
      setDeleteConfirmVisible(false);
    } catch (e) {
      setEditError('Failed to delete time trial.');
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ padding: 16, flex: 1 }}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 16, alignSelf: 'flex-start' }}>
          <Text style={{ color: '#2196F3', fontSize: 18 }}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.header}>Official Time Trials for {clubName}</Text>
        {/* FILTERS */}
        <View style={{ backgroundColor: '#f5f5f5', borderRadius: 8, padding: 12, marginBottom: 12 }}>
          {/* Row 1: Paddler and Boat Type */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            {/* Paddler Filter */}
            <View style={{ flex: 1, minWidth: 120, marginRight: 8 }}>
              <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>Paddler</Text>
              <Menu
                visible={paddlerMenuVisible}
                onDismiss={() => setPaddlerMenuVisible(false)}
                anchor={
                  <TouchableOpacity onPress={() => setPaddlerMenuVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 8, backgroundColor: '#fff' }}>
                    <Text style={{ color: filterPaddler ? '#222' : '#888' }}>{filterPaddler || 'All'}</Text>
                  </TouchableOpacity>
                }
              >
                <Menu.Item onPress={() => { setFilterPaddler(''); setPaddlerMenuVisible(false); }} title="All" />
                {paddlerOptions.map(option => (
                  <Menu.Item key={option} onPress={() => { setFilterPaddler(option); setPaddlerMenuVisible(false); }} title={option} />
                ))}
              </Menu>
            </View>
            {/* Boat Type Filter */}
            <View style={{ flex: 1, minWidth: 120 }}>
              <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>Boat Type</Text>
              <Menu
                visible={boatTypeFilterMenuVisible}
                onDismiss={() => setBoatTypeFilterMenuVisible(false)}
                anchor={
                  <TouchableOpacity onPress={() => setBoatTypeFilterMenuVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 8, backgroundColor: '#fff' }}>
                    <Text style={{ color: filterBoatType ? '#222' : '#888' }}>{filterBoatType || 'All'}</Text>
                  </TouchableOpacity>
                }
              >
                <Menu.Item onPress={() => { setFilterBoatType(''); setBoatTypeFilterMenuVisible(false); }} title="All" />
                {boatTypeOptions.map(option => (
                  <Menu.Item key={option} onPress={() => { setFilterBoatType(option); setBoatTypeFilterMenuVisible(false); }} title={option} />
                ))}
              </Menu>
            </View>
          </View>
          {/* Row 2: Distance and Paddling Side */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            {/* Distance Filter */}
            <View style={{ flex: 1, minWidth: 120, marginRight: 8 }}>
              <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>Distance</Text>
              <Menu
                visible={distanceFilterMenuVisible}
                onDismiss={() => setDistanceFilterMenuVisible(false)}
                anchor={
                  <TouchableOpacity onPress={() => setDistanceFilterMenuVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 8, backgroundColor: '#fff' }}>
                    <Text style={{ color: filterDistance ? '#222' : '#888' }}>{filterDistance || 'All'}</Text>
                  </TouchableOpacity>
                }
              >
                <Menu.Item onPress={() => { setFilterDistance(''); setDistanceFilterMenuVisible(false); }} title="All" />
                {distanceOptions.map(option => (
                  <Menu.Item key={option} onPress={() => { setFilterDistance(option); setDistanceFilterMenuVisible(false); }} title={option} />
                ))}
              </Menu>
            </View>
            {/* Paddling Side Filter */}
            <View style={{ flex: 1, minWidth: 120 }}>
              <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>Paddling Side</Text>
              <Menu
                visible={paddlingSideFilterMenuVisible}
                onDismiss={() => setPaddlingSideFilterMenuVisible(false)}
                anchor={
                  <TouchableOpacity onPress={() => setPaddlingSideFilterMenuVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 8, backgroundColor: '#fff' }}>
                    <Text style={{ color: filterPaddlingSide ? '#222' : '#888' }}>{filterPaddlingSide || 'All'}</Text>
                  </TouchableOpacity>
                }
              >
                <Menu.Item onPress={() => { setFilterPaddlingSide(''); setPaddlingSideFilterMenuVisible(false); }} title="All" />
                {paddlingSideOptions.map(option => (
                  <Menu.Item key={option} onPress={() => { setFilterPaddlingSide(option); setPaddlingSideFilterMenuVisible(false); }} title={option} />
                ))}
              </Menu>
            </View>
          </View>
          {/* Row 3: Date Range */}
          <View style={{ marginBottom: 0 }}>
            <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>Date Range</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {/* Start Date Picker */}
              <View style={{ position: 'relative', minWidth: 120, marginRight: 4 }}>
                <TouchableOpacity onPress={() => setShowStartDatePicker(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 8, backgroundColor: '#fff', minWidth: 120 }}>
                  <Text style={{ color: filterDateStart ? '#222' : '#888' }}>{filterDateStart || 'Start Date'}</Text>
                </TouchableOpacity>
                {showStartDatePicker && (
                  <View style={{ position: 'absolute', top: 48, left: 0, right: 0, zIndex: 100 }}>
                    <View style={{ backgroundColor: '#fff', borderRadius: 8, elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8 }}>
                      <DateTimePicker
                        value={filterDateStart && parseDateMMDDYYYY(filterDateStart) ? parseDateMMDDYYYY(filterDateStart) : new Date()}
                        mode="date"
                        display="default"
                        onChange={(event, selectedDate) => {
                          setShowStartDatePicker(false);
                          if (selectedDate) {
                            const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
                            const dd = String(selectedDate.getDate()).padStart(2, '0');
                            const yyyy = selectedDate.getFullYear();
                            setFilterDateStart(`${mm}/${dd}/${yyyy}`);
                          }
                        }}
                      />
                    </View>
                  </View>
                )}
              </View>
              <Text style={{ marginHorizontal: 2 }}>-</Text>
              {/* End Date Picker */}
              <View style={{ position: 'relative', minWidth: 120, marginLeft: 4 }}>
                <TouchableOpacity onPress={() => setShowEndDatePicker(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 8, backgroundColor: '#fff', minWidth: 120 }}>
                  <Text style={{ color: filterDateEnd ? '#222' : '#888' }}>{filterDateEnd || 'End Date'}</Text>
                </TouchableOpacity>
                {showEndDatePicker && (
                  <View style={{ position: 'absolute', top: 48, left: 0, right: 0, zIndex: 100 }}>
                    <View style={{ backgroundColor: '#fff', borderRadius: 8, elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8 }}>
                      <DateTimePicker
                        value={filterDateEnd && parseDateMMDDYYYY(filterDateEnd) ? parseDateMMDDYYYY(filterDateEnd) : new Date()}
                        mode="date"
                        display="default"
                        onChange={(event, selectedDate) => {
                          setShowEndDatePicker(false);
                          if (selectedDate) {
                            const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
                            const dd = String(selectedDate.getDate()).padStart(2, '0');
                            const yyyy = selectedDate.getFullYear();
                            setFilterDateEnd(`${mm}/${dd}/${yyyy}`);
                          }
                        }}
                      />
                    </View>
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>
        {loading ? (
          <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 32 }} />
        ) : error ? (
          <Text style={{ color: 'red', marginTop: 32 }}>{error}</Text>
        ) : data.length === 0 ? (
          <Text style={{ color: '#888', marginTop: 32 }}>No official time trials found for this club.</Text>
        ) : (
          <ScrollView horizontal style={{ marginTop: 12 }}>
            <View style={{ width: 900, backgroundColor: '#fafbfc' }}>
              <View style={[styles.tableRow, { backgroundColor: '#eee', borderTopLeftRadius: 6, borderTopRightRadius: 6 }]}> 
                <Text style={[styles.tableHeader, { minWidth: 140, textAlign: 'left' }]}>{'   Paddler'}</Text>
                <Text style={[styles.tableHeader, { minWidth: 110, textAlign: 'center' }]}>Date</Text>
                <Text style={[styles.tableHeader, { minWidth: 110, textAlign: 'center' }]}>Boat Type</Text>
                <Text style={[styles.tableHeader, { minWidth: 110, textAlign: 'center' }]}>Distance</Text>
                <Text style={[styles.tableHeader, { minWidth: 110, textAlign: 'center' }]}>Time</Text>
                <Text style={[styles.tableHeader, { minWidth: 130, textAlign: 'center' }]}>Paddling Side</Text>
                <Text style={[styles.tableHeader, { minWidth: 90, textAlign: 'center' }]}>Edit</Text>
              </View>
              {filteredData.map(item => (
                <View style={[styles.tableRow, { flex: undefined }]} key={item.id + item.paddlerEmail}>
                  <Text style={[styles.tableCell, { minWidth: 140, textAlign: 'left' }]}>{'   ' + item.paddlerName}</Text>
                  <Text style={[styles.tableCell, { minWidth: 110, textAlign: 'center' }]}>{item.date}</Text>
                  <Text style={[styles.tableCell, { minWidth: 110, textAlign: 'center' }]}>{item.boatType}</Text>
                  <Text style={[styles.tableCell, { minWidth: 110, textAlign: 'center' }]}>{item.distance} {item.distanceUnit}</Text>
                  <Text style={[styles.tableCell, { minWidth: 110, textAlign: 'center' }]}>{item.time}</Text>
                  <Text style={[styles.tableCell, { minWidth: 130, textAlign: 'center' }]}>{item.paddlingSide}</Text>
                  <TouchableOpacity style={{ minWidth: 90, alignItems: 'center', justifyContent: 'center' }} onPress={() => openEditModal(item)}>
                    <Text style={{ color: '#007AFF', fontWeight: 'bold', textAlign: 'center' }}>Edit</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </ScrollView>
        )}
        {/* Edit Modal */}
        <RNModal visible={editModalVisible} onDismiss={() => setEditModalVisible(false)} contentContainerStyle={{ backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8 }}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            <View>
              <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>Edit Time Trial</Text>
              <PaperTextInput
                label="Date (MM/DD/YYYY)"
                value={editFields.date}
                onChangeText={text => setEditFields(f => ({ ...f, date: text }))}
                style={{ marginBottom: 8 }}
                placeholder="MM/DD/YYYY"
                keyboardType="numeric"
              />
              {/* Boat Type Dropdown */}
              <View style={{ marginBottom: 8 }}>
                <Menu
                  visible={boatTypeMenuVisible}
                  onDismiss={() => setBoatTypeMenuVisible(false)}
                  anchor={
                    <TouchableOpacity onPress={() => setBoatTypeMenuVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 12, backgroundColor: '#fafbfc' }}>
                      <Text style={{ color: editFields.boatType ? '#222' : '#888' }}>{editFields.boatType || 'Select Boat Type'}</Text>
                    </TouchableOpacity>
                  }
                >
                  {boatTypeOptions.map(option => (
                    <Menu.Item key={option} onPress={() => { setEditFields(f => ({ ...f, boatType: option })); setBoatTypeMenuVisible(false); }} title={option} />
                  ))}
                </Menu>
              </View>
              <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                <PaperTextInput
                  label="Distance"
                  value={editFields.distance}
                  onChangeText={text => { if (/^\d*$/.test(text)) setEditFields(f => ({ ...f, distance: text })); }}
                  style={{ flex: 1, marginRight: 8 }}
                  keyboardType="numeric"
                />
                {/* Distance Unit Dropdown */}
                <View style={{ flex: 1 }}>
                  <Menu
                    visible={distanceUnitMenuVisible}
                    onDismiss={() => setDistanceUnitMenuVisible(false)}
                    anchor={
                      <TouchableOpacity onPress={() => setDistanceUnitMenuVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 12, backgroundColor: '#fafbfc' }}>
                        <Text style={{ color: editFields.distanceUnit ? '#222' : '#888' }}>{editFields.distanceUnit || 'Select Unit'}</Text>
                      </TouchableOpacity>
                    }
                  >
                    {distanceUnitOptions.map(option => (
                      <Menu.Item key={option} onPress={() => { setEditFields(f => ({ ...f, distanceUnit: option })); setDistanceUnitMenuVisible(false); }} title={option} />
                    ))}
                  </Menu>
                </View>
              </View>
              <PaperTextInput
                label="Time (hh:mm:ss)"
                value={editFields.time}
                onChangeText={text => setEditFields(f => ({ ...f, time: text }))}
                style={{ marginBottom: 8 }}
              />
              {/* Paddling Side Dropdown */}
              <View style={{ marginBottom: 8 }}>
                <Menu
                  visible={paddlingSideMenuVisible}
                  onDismiss={() => setPaddlingSideMenuVisible(false)}
                  anchor={
                    <TouchableOpacity onPress={() => setPaddlingSideMenuVisible(true)} style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, padding: 12, backgroundColor: '#fafbfc' }}>
                      <Text style={{ color: editFields.paddlingSide ? '#222' : '#888' }}>{editFields.paddlingSide || 'Select Paddling Side'}</Text>
                    </TouchableOpacity>
                  }
                >
                  {paddlingSideOptions.map(option => (
                    <Menu.Item key={option} onPress={() => { setEditFields(f => ({ ...f, paddlingSide: option })); setPaddlingSideMenuVisible(false); }} title={option} />
                  ))}
                </Menu>
              </View>
              {editError ? <Text style={{ color: 'red', marginBottom: 8 }}>{editError}</Text> : null}
              <View style={{ marginTop: 24 }}>
                <Button mode="contained" onPress={handleEditSave} style={{ backgroundColor: '#007AFF', marginBottom: 8 }}>Save</Button>
                <Button mode="contained" onPress={() => setDeleteConfirmVisible(true)} style={{ backgroundColor: '#FF3B30', marginBottom: 8 }}>Delete</Button>
                <Button mode="outlined" onPress={() => setEditModalVisible(false)} style={{ backgroundColor: '#eee' }}>Cancel</Button>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </RNModal>
        {/* Delete Confirmation Dialog */}
        <RNModal visible={deleteConfirmVisible} onDismiss={() => setDeleteConfirmVisible(false)} contentContainerStyle={{ backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8 }}>
          <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>Confirm Delete</Text>
          <Text style={{ marginBottom: 16 }}>Are you sure you want to delete this time trial? This action cannot be undone.</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Button mode="contained" onPress={handleEditDelete} style={{ backgroundColor: '#FF3B30', flex: 1, marginRight: 8 }}>Delete</Button>
            <Button mode="outlined" onPress={() => setDeleteConfirmVisible(false)} style={{ backgroundColor: '#eee', flex: 1 }}>Cancel</Button>
          </View>
        </RNModal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  tableRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderColor: '#eee', alignItems: 'center', backgroundColor: 'transparent' },
  tableHeader: { flex: 1, fontWeight: 'bold', fontSize: 16, color: '#333' },
  tableCell: { flex: 1, fontSize: 15, color: '#222' },
});
