import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert, Button, Dimensions, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LineChart } from 'react-native-chart-kit';
import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';
import { doc, collection, getDocs, updateDoc, getDoc, onSnapshot } from 'firebase/firestore';
import { Menu, Provider } from 'react-native-paper';
import { Modal as RNModal, Pressable } from 'react-native';

import { TouchableOpacity } from 'react-native';
import { useLayoutEffect } from 'react';
import { Modal, TextInput as PaperTextInput } from 'react-native-paper';
import { Picker } from '@react-native-picker/picker';

const formatTime = (timeString) => {
    if (!timeString || typeof timeString !== 'string') return '--:--:--';
    const parts = timeString.split(':').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return '--:--:--';
    const [hours, minutes, seconds] = parts;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const formatDate = (dateString) => {
    // Accepts YYYY-MM-DD or ISO, returns MM/DD/YYYY
    if (!dateString) return '';
    // Always parse as UTC to avoid timezone offset
    let d;
    if (dateString.includes('-')) {
        // YYYY-MM-DD
        const [year, month, day] = dateString.split('-').map(Number);
        d = new Date(Date.UTC(year, month - 1, day));
    } else if (dateString.includes('/')) {
        // MM/DD/YYYY
        const [month, day, year] = dateString.split('/').map(Number);
        d = new Date(Date.UTC(year, month - 1, day));
    } else {
        d = new Date(dateString);
    }
    if (isNaN(d)) return '';
    return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}/${d.getUTCFullYear()}`;
};

const TimeTrialReportScreen = ({ navigation }) => {
    // Delete handler for time trial
    const handleEditDelete = async () => {
        // Show confirm dialog before deleting
        Alert.alert(
            'Delete Time Trial',
            'Are you sure you want to delete this time trial? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const user = FIREBASE_AUTH.currentUser;
                            if (!user) {
                                setEditError('Not logged in');
                                return;
                            }
                            const userDocRef = doc(FIREBASE_DB, 'Users', user.email);
                            const trialDocRef = doc(userDocRef, 'timeTrials', editTrial.id);
                            await trialDocRef.delete ? trialDocRef.delete() : await import('firebase/firestore').then(m => m.deleteDoc(trialDocRef));
                            setTimeTrials(prev => prev.filter(t => t.id !== editTrial.id));
                            setFilteredTrials(prev => prev.filter(t => t.id !== editTrial.id));
                            setEditModalVisible(false);
                        } catch (err) {
                            setEditError('Failed to delete time trial.');
                        }
                    }
                }
            ]
        );
    };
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
            title: 'Time Trial Report',
        });
    }, [navigation]);
    const [timeTrials, setTimeTrials] = useState([]);
    const [filteredTrials, setFilteredTrials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [paddlingSide, setPaddlingSide] = useState(null);
    const [boatType, setBoatType] = useState(null);
    const [distance, setDistance] = useState(null);
    const [clubFilter, setClubFilter] = useState(null);
    const [dateRange, setDateRange] = useState('All'); // 'All', '1m', '3m', '6m', '1y'
    const [dateRangeMenuVisible, setDateRangeMenuVisible] = useState(false);
    const [paddlingSideMenuVisible, setPaddlingSideMenuVisible] = useState(false);
    const [boatTypeMenuVisible, setBoatTypeMenuVisible] = useState(false);
    const [distanceMenuVisible, setDistanceMenuVisible] = useState(false);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editTrial, setEditTrial] = useState(null);
    const [editFields, setEditFields] = useState({ date: '', boatType: '', distance: '', distanceUnit: '', time: '', paddlingSide: '' });
    // Custom modal dropdowns for edit modal
    const [editDropdownType, setEditDropdownType] = useState(null); // 'distanceUnit' | 'paddlingSide' | null
    // Custom modal dropdowns for filters (separate from edit modal)
    const [filterDropdownType, setFilterDropdownType] = useState(null); // 'dateRange' | 'club' | 'paddlingSideFilter' | 'boatType' | 'distance' | null
    const [editError, setEditError] = useState('');
    const [clubNames, setClubNames] = useState({}); // { clubId: clubName }
    const clubUnsubRef = useRef({});

    useEffect(() => {
        const fetchTimeTrials = async () => {
            try {
                const user = FIREBASE_AUTH.currentUser;
                if (!user) {
                    Alert.alert('Not Logged In', 'Please log in to view your time trials.');
                    return;
                }

                const userDocRef = doc(FIREBASE_DB, 'Users', user.email);
                const timeTrialsCollection = collection(userDocRef, 'timeTrials');
                const timeTrialsSnapshot = await getDocs(timeTrialsCollection);

                if (timeTrialsSnapshot.empty) {
                    Alert.alert('No Time Trials', 'You have not recorded any time trials yet.');
                    setTimeTrials([]);
                    setFilteredTrials([]);
                    return;
                }

                const timeTrialsList = timeTrialsSnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                setTimeTrials(timeTrialsList);
                setFilteredTrials(timeTrialsList);
            } catch (err) {
                console.error('Error fetching time trials:', err);
                setError('Failed to load time trials.');
            } finally {
                setLoading(false);
            }
        };

        fetchTimeTrials();
    }, []);

    useEffect(() => {
        // Accepts YYYY-MM-DD, MM/DD/YYYY, or ISO
        const parseDate = (dateString) => {
            if (!dateString) return new Date(0);
            if (dateString.includes('-')) return new Date(dateString);
            if (dateString.includes('/')) {
                const [month, day, year] = dateString.split('/').map(Number);
                return new Date(year, month - 1, day);
            }
            return new Date(dateString);
        };

        let filtered = timeTrials;
        // Club filter: 'all', 'official', 'unofficial'
        if (clubFilter === 'official') {
            filtered = timeTrials.filter(trial => trial.TTtype === 'Official');
        } else if (clubFilter === 'unofficial') {
            filtered = timeTrials.filter(trial => trial.TTtype !== 'Official');
        } // 'all' or null shows all time trials
        if (boatType) {
            filtered = filtered.filter(trial => trial.boatType === boatType);
        }
        // Only filter paddlingSide if boatType is not V1 and paddlingSide is set
        if (paddlingSide && boatType !== 'V1') {
            filtered = filtered.filter(trial => (trial.paddlingSide || '').toLowerCase() === paddlingSide.toLowerCase());
        }
        if (distance) {
            filtered = filtered.filter(trial => `${trial.distance} ${trial.distanceUnit}` === distance);
        }

        // Sort by date in descending order
        filtered = filtered.sort((a, b) => parseDate(b.date) - parseDate(a.date));

        setFilteredTrials(filtered);
    }, [paddlingSide, boatType, distance, clubFilter, timeTrials, clubNames]);
    

    // Real-time club name updates for official time trials
    useEffect(() => {
        // Clean up previous listeners
        Object.values(clubUnsubRef.current).forEach(unsub => unsub && unsub());
        clubUnsubRef.current = {};
        // Get all unique clubIds from official time trials
        const officialTrials = timeTrials.filter(t => t.isOfficial === true && t.clubId);
        const uniqueClubIds = Array.from(new Set(officialTrials.map(t => t.clubId)));
        let isMounted = true;
        uniqueClubIds.forEach(clubId => {
            if (!clubId) return;
            // Listen for changes to the specific club document (Clubs/{clubId})
            const clubDocRef = doc(FIREBASE_DB, 'Clubs', clubId);
            const unsub = onSnapshot(clubDocRef, (docSnap) => {
                if (docSnap.exists() && isMounted) {
                    const data = docSnap.data();
                    setClubNames(prev => ({ ...prev, [clubId]: data.clubName }));
                }
            });
            clubUnsubRef.current[clubId] = unsub;
        });
        return () => {
            isMounted = false;
            Object.values(clubUnsubRef.current).forEach(unsub => unsub && unsub());
            clubUnsubRef.current = {};
        };
    }, [timeTrials]);

    const renderHeader = () => (
        <View style={styles.tableHeader}>
            <Text style={[styles.headerText, styles.colDate]}>Date</Text>
            <Text style={[styles.headerText, styles.colBoat]}>Boat Type</Text>
            <Text style={[styles.headerText, styles.colDistance]}>Distance</Text>
            <Text style={[styles.headerText, styles.colTime]}>Time</Text>
            <Text style={[styles.headerText, styles.colSide]}>Paddling Side</Text>
            <Text style={[styles.headerText, styles.colClub]}>Club</Text>
            <Text style={[styles.headerText, styles.colEdit]}></Text>
        </View>
    );

    const renderItem = ({ item }) => (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[styles.tableRow, item.isOfficial === true && styles.officialTimeTrial, { flex: 1, flexDirection: 'row', alignItems: 'center' }]}> 
                <Text style={[styles.rowText, styles.colDate]}>{formatDate(item.date)}</Text>
                <View style={styles.borderRight} />
                <Text style={[styles.rowText, styles.colBoat]}>{item.boatType}</Text>
                <View style={styles.borderRight} />
                <Text style={[styles.rowText, styles.colDistance]}>{item.distance} {item.distanceUnit}</Text>
                <View style={styles.borderRight} />
                <Text style={[styles.rowText, styles.colTime]}>{formatTime(item.time)}</Text>
                <View style={styles.borderRight} />
                <Text style={[styles.rowText, styles.colSide]}> {
                    item.paddlingSide
                        ? item.paddlingSide.toLowerCase() === 'right'
                            ? 'Right'
                            : item.paddlingSide.toLowerCase() === 'left'
                            ? 'Left'
                            : item.paddlingSide.toLowerCase() === 'both'
                            ? 'Both'
                            : item.paddlingSide
                        : 'N/A'
                } </Text>
                <View style={styles.borderRight} />
                <Text style={[styles.rowText, styles.colClub]}>
                  {/* Always show live club name from Clubs collection for official time trials */}
                  {item.isOfficial === true
                    ? (item.clubId && clubNames[item.clubId] ? clubNames[item.clubId] : 'N/A')
                    : 'N/A'}
                </Text>
                <View style={styles.borderRight} />
                <View style={[styles.colEdit, { alignItems: 'center', justifyContent: 'center' }]}> 
                  {/* Only show Edit for unofficial time trials (isOfficial !== true) */}
                  {item.isOfficial !== true && (
                    <TouchableOpacity onPress={() => openEditModal(item)}>
                        <Text style={{ color: '#007AFF', fontSize: 12 }}>Edit</Text>
                    </TouchableOpacity>
                  )}
                </View>
            </View>
        </View>
    );

    const openEditModal = (trial) => {
        setFilterDropdownType(null); // Close any open filter dropdown
        setEditTrial(trial);
        setEditFields({
            date: formatDate(trial.date),
            boatType: trial.boatType,
            distance: trial.distance,
            distanceUnit: trial.distanceUnit,
            time: trial.time,
            paddlingSide: trial.paddlingSide || '',
        });
        setEditError('');
        setEditModalVisible(true);
    };

    const handleEditSave = async () => {
        // Validate fields (reuse AddTimeTrialScreen logic)
        if (!/^\d{2}\/\d{2}\/\d{4}$/.test(editFields.date)) {
            setEditError('Date must be in MM/DD/YYYY format');
            return;
        }
        const [month, day, year] = editFields.date.split('/').map(Number);
        const dateObj = new Date(year, month - 1, day);
        const now = new Date();
        if (
            dateObj.getFullYear() !== year ||
            dateObj.getMonth() !== month - 1 ||
            dateObj.getDate() !== day
        ) {
            setEditError('Invalid date');
            return;
        } else if (year < 1900) {
            setEditError('Year must be 1900 or later');
            return;
        } else if (dateObj > now) {
            setEditError('Date cannot be in the future');
            return;
        }
        if (!/^([0-1]?\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(editFields.time)) {
            setEditError('Time must be in hh:mm:ss (24-hour) format');
            return;
        }
        if (!editFields.boatType || !editFields.distance || !editFields.distanceUnit) {
            setEditError('All fields are required');
            return;
        }
        // Only allow numbers in distance
        if (!/^\d+$/.test(editFields.distance)) {
            setEditError('Distance must be a number');
            return;
        }
        // Convert MM/DD/YYYY to YYYY-MM-DD
        const dateToStore = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        try {
            const user = FIREBASE_AUTH.currentUser;
            if (!user) {
                setEditError('Not logged in');
                return;
            }
            const userDocRef = doc(FIREBASE_DB, 'Users', user.email);
            const trialDocRef = doc(userDocRef, 'timeTrials', editTrial.id);
            await updateDoc(trialDocRef, {
                date: dateToStore,
                boatType: editFields.boatType,
                distance: editFields.distance,
                distanceUnit: editFields.distanceUnit,
                time: editFields.time,
                paddlingSide: editFields.paddlingSide,
            });
            // Update local state
            setTimeTrials(prev => prev.map(t => t.id === editTrial.id ? { ...t, ...editFields, date: dateToStore } : t));
            setFilteredTrials(prev => prev.map(t => t.id === editTrial.id ? { ...t, ...editFields, date: dateToStore } : t));
            setEditModalVisible(false);
        } catch (err) {
            setEditError('Failed to update time trial.');
        }
    };

    if (loading) {
        return <ActivityIndicator size="large" color="#0000ff" style={styles.loader} />;
    }

    if (error) {
        return (
            <View style={styles.container}>
                <Text>{error}</Text>
            </View>
        );
    }

    // Only show unique distances in the filter, based on all timeTrials
    const distances = Array.from(new Set(timeTrials.map(trial => `${trial.distance} ${trial.distanceUnit}`))).filter(Boolean);

    // Only show unique clubs present in the report, using live clubName from clubNames mapping (by clubId)
    const clubIdSet = new Set();
    timeTrials.forEach(t => {
      if (t.clubId && t.clubId.trim() !== '') clubIdSet.add(t.clubId);
    });
    const clubOptions = Array.from(clubIdSet)
      .map(clubId => ({ clubId, clubName: clubNames[clubId] || 'Loading...' }))
      .sort((a, b) => a.clubName.localeCompare(b.clubName));

    // Prepare data for the time trend graph (sorted by date ascending)
    const parseDate = (dateString) => {
        if (!dateString) return new Date(0);
        if (dateString.includes('-')) return new Date(dateString);
        if (dateString.includes('/')) {
            const [month, day, year] = dateString.split('/').map(Number);
            return new Date(year, month - 1, day);
        }
        return new Date(dateString);
    };

    // Date range filter for both graph and table
    const now = new Date();
    let minDate = null;
    if (dateRange === '1m') {
      minDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    } else if (dateRange === '3m') {
      minDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    } else if (dateRange === '6m') {
      minDate = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    } else if (dateRange === '1y') {
      minDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
    }
    const filteredByDate = [...filteredTrials].filter(trial => {
      if (!minDate) return true;
      const d = parseDate(trial.date);
      return d >= minDate && d <= now;
    });
    const sortedForGraph = [...filteredByDate].sort((a, b) => parseDate(a.date) - parseDate(b.date));
    // Format for graph: mm/dd/yy
    const formatGraphDate = (dateString) => {
        if (!dateString) return '';
        let d;
        if (dateString.includes('-')) {
            const [year, month, day] = dateString.split('-').map(Number);
            d = new Date(Date.UTC(year, month - 1, day));
        } else if (dateString.includes('/')) {
            const [month, day, year] = dateString.split('/').map(Number);
            d = new Date(Date.UTC(year, month - 1, day));
        } else {
            d = new Date(dateString);
        }
        if (isNaN(d)) return '';
        const yr = String(d.getUTCFullYear()).slice(-2);
        return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}/${yr}`;
    };
    const graphLabels = sortedForGraph.map(trial => formatGraphDate(trial.date));
    const graphData = sortedForGraph.map(trial => {
        // Convert time string to seconds for graphing
        if (!trial.time) return 0;
        const parts = trial.time.split(':').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return 0;
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    });

    // Pad y-axis range to at least 10 seconds, but do not start at 0 unless minY is 0
    let minY = Math.min(...graphData);
    let maxY = Math.max(...graphData);
    let segments = 5;
    if (minY === Infinity || maxY === -Infinity) {
      minY = 0;
      maxY = 10;
    } else {
      // Always start y-axis at the lowest time value (no padding)
      minY = Math.min(...graphData);
      maxY = Math.max(...graphData);
      // For small ranges, reduce segments for clarity
      if (maxY - minY < 10) {
        segments = 2;
      } else if (maxY - minY < 15) {
        segments = 3;
      }
    }

    // Format y-axis labels as mm:ss
    const formatSeconds = s => {
      // Show as 's seconds' (e.g., 's 255')
      s = Math.round(s);
      if (isNaN(s) || s < 0) return 's 0';
      return `s ${s}`;
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
            <Provider>
                <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
                    <View style={styles.container}>
                        {/* Filters: 2 on first row, 2 on second row, paddling side on third row */}
                        <View style={styles.filterGrid}>
                          {/* First row: Date Range, Club */}
                          <View style={styles.filterGridRow}>
                            <View style={styles.filterColGrid}>
<TouchableOpacity style={[styles.filterButton, { width: 120 }]} onPress={() => { setEditModalVisible(false); setFilterDropdownType('dateRange'); }}>
                                <MaterialIcons name="date-range" size={16} color="#007AFF" style={{ marginRight: 1 }} />
                                <Text style={styles.filterButtonText} numberOfLines={1} ellipsizeMode="tail">
                                  {dateRange === 'All' ? 'All Dates'
                                    : dateRange === '1m' ? '1 Month'
                                    : dateRange === '3m' ? '3 Months'
                                    : dateRange === '6m' ? '6 Months'
                                    : dateRange === '1y' ? '1 Year'
                                    : dateRange}
                                </Text>
                                <MaterialIcons name="arrow-drop-down" size={16} color="#007AFF" />
                              </TouchableOpacity>
                            </View>
                            <View style={styles.filterColGrid}>
<TouchableOpacity style={[styles.filterButton, { width: 120 }]} onPress={() => { setEditModalVisible(false); setFilterDropdownType('club'); }}>
                                <MaterialIcons name="filter-list" size={16} color="#007AFF" style={{ marginRight: 0 }} />
                                <Text style={styles.filterButtonText} numberOfLines={1} ellipsizeMode="tail">
                                  {clubFilter === 'official' ? 'Official'
                                    : clubFilter === 'unofficial' ? 'Unofficial'
                                    : clubFilter === 'all' ? 'All'
                                    : clubFilter === null || clubFilter === undefined ? 'Club'
                                    : 'Club'}
                                </Text>
                                <MaterialIcons name="arrow-drop-down" size={16} color="#007AFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                          {/* Second row: Boat Type, Distance */}
                          <View style={styles.filterGridRow}>
                            <View style={styles.filterColGrid}>
<TouchableOpacity style={[styles.filterButton, { width: 120 }]} onPress={() => { setEditModalVisible(false); setFilterDropdownType('boatType'); }}>
                                <MaterialIcons name="filter-list" size={16} color="#007AFF" style={{ marginRight: 2 }} />
                                <Text style={styles.filterButtonText} numberOfLines={1} ellipsizeMode="tail">{boatType ? boatType : "Boat Type"}</Text>
                                <MaterialIcons name="arrow-drop-down" size={16} color="#007AFF" />
                              </TouchableOpacity>
                            </View>
                            <View style={styles.filterColGrid}>
<TouchableOpacity style={[styles.filterButton, { width: 120 }]} onPress={() => { setEditModalVisible(false); setFilterDropdownType('distance'); }}>
                                <MaterialIcons name="filter-list" size={16} color="#007AFF" style={{ marginRight: 2 }} />
                                <Text style={styles.filterButtonText} numberOfLines={1} ellipsizeMode="tail">{distance ? distance : "Distance"}</Text>
                                <MaterialIcons name="arrow-drop-down" size={16} color="#007AFF" />
                              </TouchableOpacity>
                            </View>
                          </View>
                          {/* Third row: Paddling Side (only if not V1) */}
                          {boatType !== 'V1' && (
                            <View style={[styles.filterGridRow, { justifyContent: 'center' }]}> 
                              <View style={[styles.filterColGrid, { maxWidth: undefined, minWidth: 0, flex: 0 }]}> 
<TouchableOpacity style={[styles.filterButton, { width: 180 }]} onPress={() => { setEditModalVisible(false); setFilterDropdownType('paddlingSideFilter'); }}>
                                  <MaterialIcons name="filter-list" size={16} color="#007AFF" style={{ marginRight: 0 }} />
                                  <Text style={styles.filterButtonText} numberOfLines={1} ellipsizeMode="tail">{paddlingSide ? paddlingSide : "Paddling Side"}</Text>
                                  <MaterialIcons name="arrow-drop-down" size={15} color="#007AFF" />
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}
                        </View>

                {/* Time Trend Graph */}
                {graphData.length > 1 && (
                  <View style={{ marginBottom: 2, position: 'relative', width: Dimensions.get('window').width - 40 }}>
                    <LineChart
                      data={{
                        labels: graphLabels,
                        datasets: [
                          {
                            data: graphData,
                          },
                        ],
                      }}
                      width={Dimensions.get('window').width - 40}
                      height={220}
                      yAxisSuffix=""
                      chartConfig={{
                        backgroundColor: '#fff',
                        backgroundGradientFrom: '#fff',
                        backgroundGradientTo: '#fff',
                        decimalPlaces: 0,
                        color: (opacity = 1) => `rgba(0, 0, 255, ${opacity})`,
                        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                        style: { borderRadius: 16 },
                        propsForDots: { r: '4', strokeWidth: '2', stroke: '#007AFF' },
                        propsForLabels: { fontSize: 8 },
                        propsForBackgroundLines: { stroke: '#eee' },
                        formatYLabel: formatSeconds,
                      }}
                      style={{ marginVertical: 8, borderRadius: 16, paddingBottom: 16 }}
                      formatXLabel={label => label}
                      verticalLabelRotation={0}
                      yLabelsOffset={24}
                      xLabelsOffset={-8}
                      segments={segments}
                      yMin={minY}
                      yMax={maxY}
                    />
                    {/* Vertical units label inside chart area */}
                    <View style={{ position: 'absolute', left: 24, top: 68, height: 100, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-90deg' }] }}>
                      <Text style={{ fontSize: 10, color: '#555', textAlign: 'center' }}>(seconds)</Text>
                    </View>
                  </View>
                )}

                <ScrollView horizontal style={{ marginBottom: 10 }} contentContainerStyle={{ minWidth: 700 }}>
                  <View style={styles.table}>
                    <FlatList
                      data={[...filteredByDate].sort((a, b) => parseDate(b.date) - parseDate(a.date))}
                      renderItem={renderItem}
                      keyExtractor={item => item.id}
                      ListHeaderComponent={renderHeader}
                      style={{ maxHeight: 400 }}
                    />
                  </View>
                </ScrollView>
                <View style={styles.keyContainer}>
                    <Text style={styles.keyText}>Official Time Trials are highlighted in red.</Text>
                </View>

                {editModalVisible && !filterDropdownType && (
  <Modal visible={editModalVisible} onDismiss={() => setEditModalVisible(false)} contentContainerStyle={{ backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8 }}>
    <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>Edit Time Trial</Text>
    <PaperTextInput
      label="Date (MM/DD/YYYY)"
      value={editFields.date}
      onChangeText={text => setEditFields(f => ({ ...f, date: text }))}
      style={{ marginBottom: 8 }}
    />
    <PaperTextInput
      label="Boat Type"
      value={editFields.boatType}
      onChangeText={text => setEditFields(f => ({ ...f, boatType: text }))}
      style={{ marginBottom: 8 }}
    />
    <View style={{ flexDirection: 'row', marginBottom: 8 }}>
      <PaperTextInput
        label="Distance"
        value={editFields.distance}
        onChangeText={text => {
          // Only allow numbers to be typed
          if (/^\d*$/.test(text)) {
            setEditFields(f => ({ ...f, distance: text }));
          }
        }}
        style={{ flex: 1, marginRight: 8 }}
        keyboardType="numeric"
      />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 12, color: '#888', marginBottom: 2, marginLeft: 2 }}>Distance Unit</Text>
        <TouchableOpacity
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#f2f2f2',
            borderRadius: 6,
            paddingHorizontal: 8,
            minWidth: 120,
            maxWidth: 160,
            minHeight: 40,
            height: 40,
            flex: 1,
          }}
          onPress={() => setEditDropdownType('distanceUnit')}
        >
          <MaterialIcons name="arrow-drop-down" size={20} color="#007AFF" style={{ marginRight: 6 }} />
          <Text style={{ fontSize: 14, color: '#222', flex: 1, lineHeight: 20, fontWeight: 'normal', textAlignVertical: 'center' }} numberOfLines={1} ellipsizeMode="tail">
            {editFields.distanceUnit && editFields.distanceUnit.trim() !== '' ? editFields.distanceUnit : 'Select Unit'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
    <PaperTextInput
      label="Time (hh:mm:ss)"
      value={editFields.time}
      onChangeText={text => setEditFields(f => ({ ...f, time: text }))}
      style={{ marginBottom: 8 }}
    />
    <View style={{ marginBottom: 8 }}>
      <Text style={{ fontSize: 12, color: '#888', marginBottom: 2, marginLeft: 2 }}>Paddling Side</Text>
      <TouchableOpacity
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#f2f2f2',
          borderRadius: 6,
          paddingHorizontal: 8,
          minWidth: 80,
          maxWidth: 110,
          minHeight: 40,
          height: 40,
          flex: 1,
        }}
        onPress={() => setEditDropdownType('paddlingSide')}
      >
        <MaterialIcons name="arrow-drop-down" size={20} color="#007AFF" style={{ marginRight: 6 }} />
        <Text style={{ fontSize: 14, color: '#222', flex: 1, lineHeight: 20, fontWeight: 'normal', textAlignVertical: 'center' }} numberOfLines={1} ellipsizeMode="tail">
          {editFields.paddlingSide && editFields.paddlingSide.trim() !== '' ? editFields.paddlingSide : 'Select Paddling Side'}
        </Text>
      </TouchableOpacity>
    </View>
    {editError ? <Text style={{ color: 'red', marginBottom: 8 }}>{editError}</Text> : null}
    {/* Custom Dropdown Modal for Edit Fields */}
    <RNModal
      animationType="slide"
      transparent={true}
      visible={!!editDropdownType}
      onRequestClose={() => setEditDropdownType(null)}
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, minWidth: 180, maxWidth: 260, alignItems: 'center' }}>
          <Text style={{ fontWeight: 'bold', fontSize: 15, marginBottom: 4 }}>
            {editDropdownType === 'distanceUnit' ? 'Select Distance Unit' :
              editDropdownType === 'paddlingSide' ? 'Select Paddling Side' : ''}
          </Text>
          <View style={{ width: '100%', alignItems: 'center' }}>
            <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 0 }} nestedScrollEnabled={true} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {editDropdownType === 'distanceUnit' && [
                { label: 'meters', value: 'meters' },
                { label: 'miles', value: 'miles' },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.value}
                  style={{ paddingVertical: 8, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', width: 130 }}
                  onPress={() => {
                    setEditFields(f => ({ ...f, distanceUnit: opt.value }));
                    setEditDropdownType(null);
                  }}
                >
                  <Text style={{ fontSize: 15 }}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
              {editDropdownType === 'paddlingSide' && [
                { label: 'Left', value: 'Left' },
                { label: 'Right', value: 'Right' },
                { label: 'Both', value: 'Both' },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.value}
                  style={{ paddingVertical: 8, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', width: 130 }}
                  onPress={() => {
                    setEditFields(f => ({ ...f, paddlingSide: opt.value }));
                    setEditDropdownType(null);
                  }}
                >
                  <Text style={{ fontSize: 15 }}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={{ marginTop: 10, alignSelf: 'center' }} onPress={() => setEditDropdownType(null)}>
              <Text style={{ color: '#007AFF', fontWeight: 'bold', fontSize: 15 }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </RNModal>
    <View style={{ marginTop: 24 }}>
      <Button title="Save" onPress={handleEditSave} color="#007AFF" />
      <View style={{ height: 8 }} />
      <Button title="Delete" onPress={handleEditDelete} color="#FF3B30" />
      <View style={{ height: 8 }} />
      <Button title="Cancel" onPress={() => setEditModalVisible(false)} color="#888" />
    </View>
  </Modal>
)}

{!!filterDropdownType && !editModalVisible && (
  <RNModal
    animationType="slide"
    transparent={true}
    visible={!!filterDropdownType}
    onRequestClose={() => setFilterDropdownType(null)}
  >
    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ backgroundColor: '#fff', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, minWidth: 180, maxWidth: 260, alignItems: 'center' }}>
        <Text style={{ fontWeight: 'bold', fontSize: 15, marginBottom: 4 }}>
          {filterDropdownType === 'dateRange' ? 'Select Date Range' :
            filterDropdownType === 'club' ? 'Select Club' :
              filterDropdownType === 'paddlingSideFilter' ? 'Select Paddling Side' :
                filterDropdownType === 'boatType' ? 'Select Boat Type' :
                  filterDropdownType === 'distance' ? 'Select Distance' : ''}
        </Text>
        <View style={{ width: '100%', alignItems: 'center' }}>
          <ScrollView style={{ width: '100%' }} contentContainerStyle={{ alignItems: 'center', paddingBottom: 0 }} nestedScrollEnabled={true} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {filterDropdownType === 'dateRange' && [
              { label: 'All', value: 'All' },
              { label: '1 Month', value: '1m' },
              { label: '3 Months', value: '3m' },
              { label: '6 Months', value: '6m' },
              { label: '1 Year', value: '1y' },
            ].map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={{ paddingVertical: 8, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', width: 130 }}
                onPress={() => {
                  setDateRange(opt.value);
                  setFilterDropdownType(null);
                }}
              >
                <Text style={{ fontSize: 15 }}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
            {filterDropdownType === 'club' && [
              { label: 'All', value: 'all' },
              { label: 'Official', value: 'official' },
              { label: 'Unofficial', value: 'unofficial' }
            ].map(opt => (
              <TouchableOpacity
                key={opt.label}
                style={{ paddingVertical: 8, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', width: 130 }}
                onPress={() => {
                  setClubFilter(opt.value);
                  setFilterDropdownType(null);
                }}
              >
                <Text style={{ fontSize: 15 }}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
            {filterDropdownType === 'paddlingSideFilter' && [
              { label: 'All', value: null },
              { label: 'Left', value: 'Left' },
              { label: 'Right', value: 'Right' },
            ].map(opt => (
              <TouchableOpacity
                key={opt.value === null ? 'all' : opt.value}
                style={{ paddingVertical: 8, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', width: 130 }}
                onPress={() => {
                  setPaddlingSide(opt.value);
                  setFilterDropdownType(null);
                }}
              >
                <Text style={{ fontSize: 15 }}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
            {filterDropdownType === 'boatType' && [
              { label: 'All', value: null },
              { label: 'OC1', value: 'OC1' },
              { label: 'OC2', value: 'OC2' },
              { label: 'V1', value: 'V1' },
              { label: 'Perg', value: 'Perg' },
            ].map(opt => (
              <TouchableOpacity
                key={opt.value === null ? 'all' : opt.value}
                style={{ paddingVertical: 8, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', width: 130 }}
                onPress={() => {
                  setBoatType(opt.value);
                  setFilterDropdownType(null);
                }}
              >
                <Text style={{ fontSize: 15 }}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
            {filterDropdownType === 'distance' && [
              { label: 'All', value: null },
              ...distances.map(dist => ({ label: dist, value: dist })),
            ].map(opt => (
              <TouchableOpacity
                key={opt.value === null ? 'all' : opt.value}
                style={{ paddingVertical: 8, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', width: 130 }}
                onPress={() => {
                  setDistance(opt.value);
                  setFilterDropdownType(null);
                }}
              >
                <Text style={{ fontSize: 15 }}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={{ marginTop: 10, alignSelf: 'center' }} onPress={() => setFilterDropdownType(null)}>
            <Text style={{ color: '#007AFF', fontWeight: 'bold', fontSize: 15 }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </RNModal>
)}
                    </View>
                </ScrollView>
            </Provider>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#f5f5f5',
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    table: {
        flexDirection: 'column',
        borderColor: '#000',
        borderWidth: 1,
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#ddd',
        padding: 10,
        borderBottomWidth: 1,
        borderColor: '#000',
    },
    headerText: {
        fontWeight: 'bold',
        textAlign: 'center',
        fontSize: 12,
        paddingVertical: 2,
    },
    // Consistent column widths for all rows and header
    colDate: {
        flex: 1.2,
        minWidth: 70,
        textAlign: 'center',
    },
    colBoat: {
        flex: 1,
        minWidth: 60,
        textAlign: 'center',
    },
    colDistance: {
        flex: 1.2,
        minWidth: 80,
        textAlign: 'center',
    },
    colTime: {
        flex: 1,
        minWidth: 70,
        textAlign: 'center',
    },
    colSide: {
        flex: 1,
        minWidth: 60,
        textAlign: 'center',
    },
    colClub: {
        flex: 1.2,
        minWidth: 80,
        textAlign: 'center',
    },
    colEdit: {
        flex: 0.7,
        minWidth: 45,
        textAlign: 'center',
    },
    tableRow: {
        backgroundColor: '#fff',
        padding: 10,
        borderBottomWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
    },
    rowText: {
        fontSize: 11,
        textAlign: 'center',
    },
    borderRight: {
        borderRightWidth: 1,
        borderColor: '#ddd',
        height: '100%',
    },
    officialTimeTrial: {
        backgroundColor: '#ffcccc',
    },
    filterGrid: {
      flexDirection: 'column',
      width: '100%',
      marginBottom: 12,
      gap: 4,
    },
    filterGridRow: {
      flexDirection: 'row',
      width: '100%',
      gap: 1,
      marginBottom: 2,
    },
    filterColGrid: {
      flex: 1,
      minWidth: 0,
      marginHorizontal: 2,
      maxWidth: 160,
    },
    filterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f2f2f2',
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 4,
        minWidth: 0,
        flex: 1,
        justifyContent: 'flex-start', // left align content
    },
    filterButtonText: {
        fontSize: 12,
        color: '#007AFF',
        flexShrink: 1,
        marginRight: 2,
        textAlign: 'left', // left align text
    },
    keyContainer: {
        marginTop: 20,
        padding: 10,
        backgroundColor: '#fff',
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    keyText: {
        textAlign: 'center',
        color: '#ff0000',
    },
});

export default TimeTrialReportScreen;
