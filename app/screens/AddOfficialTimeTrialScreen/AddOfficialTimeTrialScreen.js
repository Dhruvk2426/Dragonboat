import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Keyboard, TouchableWithoutFeedback, Modal, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextInput as PaperTextInput, Button } from 'react-native-paper';
import DropDownPicker from 'react-native-dropdown-picker';
import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';
import { doc, collection, addDoc, getDocs, getDoc, query, where } from 'firebase/firestore';

const AddOfficialTimeTrialScreen = ({ navigation, route }) => {
    // Read params from route
    const { clubId, clubName, clubCode, date: paramDate, distance: paramDistance, distanceUnit: paramDistanceUnit } = route?.params || {};
    // Club info from params only
    const [clubs, setClubs] = useState([]); // Not used for picker
    const [selectedClub] = useState(clubId || '');
    // Member selection
    const [members, setMembers] = useState([]);
    const [selectedMember, setSelectedMember] = useState(null);
    const [openMember, setOpenMember] = useState(false);
    // Dropdowns
    const [paddlingSide, setPaddlingSide] = useState(null);
    const [openPaddlingSide, setOpenPaddlingSide] = useState(false);
    const [boatType, setBoatType] = useState(null);
    const [openBoatType, setOpenBoatType] = useState(false);
    const [distance, setDistance] = useState(paramDistance || null);
    const [openDistance, setOpenDistance] = useState(false);
    const [distanceUnit, setDistanceUnit] = useState(paramDistanceUnit || 'meters');
    const [openDistanceUnit, setOpenDistanceUnit] = useState(false);
    const [customDistance, setCustomDistance] = useState('');
    // Time
    const [hours, setHours] = useState(0);
    const [minutes, setMinutes] = useState(0);
    const [seconds, setSeconds] = useState(0);
    const [openHours, setOpenHours] = useState(false);
    const [openMinutes, setOpenMinutes] = useState(false);
    const [openSeconds, setOpenSeconds] = useState(false);
    // Distances
    const [uniqueDistances, setUniqueDistances] = useState([
        '100',
        '200',
        '250',
        '400',
        '500',
        '1000',
        '2000',
    ]);
    // Date
    const [date, setDate] = useState(paramDate || '');

    // No confirmation modal needed
// ...existing code continues here...
    useEffect(() => {
        navigation.setOptions({
            headerLeft: () => null,
            title: 'Add Official Time Trial',
        });
    }, [navigation]);
    useEffect(() => {
        const fetchClubs = async () => {
            try {
                const user = FIREBASE_AUTH.currentUser;
                if (!user) return;
                const clubsRef = collection(FIREBASE_DB, 'Clubs');
                const q = query(clubsRef, where('createdBy', '==', user.email));
                const snapshot = await getDocs(q);
                const clubList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setClubs(clubList);
            } catch (e) {
                console.log('Error fetching clubs:', e);
            }
        };
        fetchClubs();
    }, []);

    // Fetch members for selected club (by clubId from params)
    useEffect(() => {
        const fetchMembers = async () => {
            // Use clubCode as the document ID for Clubs, fallback to clubId if not provided
            const clubDocId = clubCode || clubId;
            console.log('[AddOfficialTimeTrialScreen] clubCode param:', clubCode, '| clubId param:', clubId);
            if (!clubDocId) {
                console.log('[AddOfficialTimeTrialScreen] No clubCode or clubId provided, cannot fetch members.');
                setMembers([]);
                return;
            }
            const membersRef = collection(FIREBASE_DB, 'Clubs', clubDocId, 'members');
            console.log('[AddOfficialTimeTrialScreen] Fetching members from path:', `Clubs/${clubDocId}/members`);
            const snapshot = await getDocs(membersRef);
            console.log('[AddOfficialTimeTrialScreen] Number of member docs fetched:', snapshot.size);
            const membersList = snapshot.docs.map(doc => {
                const data = doc.data();
                // Use email as id if available, fallback to doc.id, and always provide a label
                return { id: data.email || doc.id, fullname: data.fullname || data.email || doc.id || '(no name)', raw: data };
            });
            console.log('[AddOfficialTimeTrialScreen] Members loaded:', membersList);
            setMembers(membersList);
        };
        fetchMembers();
    }, [clubCode, clubId]);

    // All modal/dropdown logic removed; only Picker-based selection is used

    // Save time trial to Firestore
    const submitTimeTrial = async () => {
        try {
            const user = FIREBASE_AUTH.currentUser;
            if (!user) {
                Alert.alert('Not Logged In', 'Please log in to submit time trials.');
                return;
            }
            const clubDocId = clubCode || clubId;
            if (!clubDocId) {
                Alert.alert('No Club', 'No club information found.');
                return;
            }
            // Format time as hh:mm:ss
            const pad = (n) => String(n).padStart(2, '0');
            const formattedTime = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
            const timeTrialData = {
                clubId: clubDocId,
                clubName: clubName || '',
                memberId: selectedMember,
                paddlingSide,
                boatType,
                distance,
                distanceUnit,
                hours,
                minutes,
                seconds,
                time: formattedTime,
                date: date || new Date().toISOString().slice(0, 10),
                createdBy: user.email,
                createdAt: new Date().toISOString(),
                isOfficial: true,
            };
            console.log('[submitTimeTrial] user.email:', user.email);
            console.log('[submitTimeTrial] timeTrialData:', timeTrialData);
            if (!selectedMember) {
                Alert.alert('No Member Selected', 'Please select a member to submit the time trial.');
                return;
            }
            const ref = collection(FIREBASE_DB, 'Users', selectedMember, 'timeTrials');
            console.log('[submitTimeTrial] Firestore ref:', ref.path || ref._path || ref);
            const result = await addDoc(ref, timeTrialData);
            console.log('[submitTimeTrial] addDoc result:', result);
            Alert.alert('Success', 'Time trial submitted!');
            // Clear all fields after successful submission
            setSelectedMember(null);
            setPaddlingSide(null);
            setBoatType(null);
            setDistance(null);
            setDistanceUnit('meters');
            setCustomDistance('');
            setHours(0);
            setMinutes(0);
            setSeconds(0);
            setDate(paramDate || '');
        } catch (error) {
            console.error('Error submitting time trial:', error);
            Alert.alert('Error', 'Failed to submit time trial. Please try again.');
        }
    };

    const handleTimeTrialSubmission = () => {
        const user = FIREBASE_AUTH.currentUser;
        if (!user) {
            Alert.alert('No Member Selected', 'Please select a member to submit the time trial.');
            return;
        }
        if (distance === 'custom' && !customDistance) {
            Alert.alert('Custom Distance Required', 'Please enter a custom distance.');
            return;
        }
        submitTimeTrial();
    };

    // Enable submit button only if required fields are filled
    // Enable submit button only if all fields are filled and time is not 00:00:00
    const isSubmitEnabled =
        selectedMember &&
        paddlingSide &&
        boatType &&
        distance &&
        (distance !== 'custom' || (customDistance && customDistance.trim() !== '')) &&
        (hours !== null && minutes !== null && seconds !== null) &&
        (Number(hours) + Number(minutes) + Number(seconds) > 0);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top', 'left', 'right']}>
            {/* Top-left back arrow, always fixed */}
            <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.absoluteBackButton}
                hitSlop={{ top: 20, left: 20, bottom: 20, right: 20 }}
            >
                <Text style={{ color: '#2196F3', fontSize: 22 }}>← Back</Text>
            </TouchableOpacity>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <ScrollView contentContainerStyle={[styles.container, { paddingTop: 20, paddingBottom: 40 }]}> {/* Safe padding for dynamic island and bottom */}
                    {(date || distance) && (
                        <View style={{ marginBottom: 10 }}>
                            {date ? <Text style={{ fontWeight: 'bold' }}>Date: {date}</Text> : null}
                            {distance ? <Text style={{ fontWeight: 'bold' }}>Distance: {distance} {distanceUnit}</Text> : null}
                        </View>
                    )}
                    <View style={styles.formContainer}>
                        {/* Member Dropdown */}
                        <DropDownPicker
                            open={openMember}
                            setOpen={(open) => {
                                setOpenMember(open);
                                if (open) {
                                    setOpenPaddlingSide(false);
                                    setOpenBoatType(false);
                                    setOpenDistance(false);
                                    setOpenHours(false);
                                    setOpenMinutes(false);
                                    setOpenSeconds(false);
                                }
                            }}
                            value={selectedMember}
                            setValue={setSelectedMember}
                            items={members.map(m => ({ label: m.fullname, value: m.id }))}
                            placeholder={members.length === 0 ? 'No members found' : 'Select Member'}
                            style={{ marginBottom: 12 }}
                            zIndex={4000}
                            disabled={members.length === 0}
                        />
                        {/* Paddling Side Dropdown */}
                        <DropDownPicker
                            open={openPaddlingSide}
                            setOpen={(open) => {
                                setOpenPaddlingSide(open);
                                if (open) {
                                    setOpenMember(false);
                                    setOpenBoatType(false);
                                    setOpenDistance(false);
                                    setOpenHours(false);
                                    setOpenMinutes(false);
                                    setOpenSeconds(false);
                                }
                            }}
                            value={paddlingSide}
                            setValue={setPaddlingSide}
                            items={[
                                { label: 'Left', value: 'Left' },
                                { label: 'Right', value: 'Right' },
                                { label: 'Both', value: 'Both' },
                            ]}
                            placeholder="Paddling Side"
                            style={{ marginBottom: 12 }}
                            zIndex={3000}
                        />
                        {/* Boat Type Dropdown */}
                        <DropDownPicker
                            open={openBoatType}
                            setOpen={(open) => {
                                setOpenBoatType(open);
                                if (open) {
                                    setOpenMember(false);
                                    setOpenPaddlingSide(false);
                                    setOpenDistance(false);
                                    setOpenHours(false);
                                    setOpenMinutes(false);
                                    setOpenSeconds(false);
                                }
                            }}
                            value={boatType}
                            setValue={setBoatType}
                            items={[
                                { label: 'OC1', value: 'OC1' },
                                { label: 'OC2', value: 'OC2' },
                                { label: 'V1', value: 'V1' },
                                { label: 'PERG', value: 'PERG' },
                            ]}
                            placeholder="Boat Type"
                            style={{ marginBottom: 12 }}
                            zIndex={2000}
                        />
                        {/* Distance and Unit Dropdowns */}
                        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                          <View style={{ flex: 1 }}>
                            <DropDownPicker
                              open={openDistance}
                              setOpen={(open) => {
                                setOpenDistance(open);
                                if (open) {
                                  setOpenMember(false);
                                  setOpenPaddlingSide(false);
                                  setOpenBoatType(false);
                                  setOpenHours(false);
                                  setOpenMinutes(false);
                                  setOpenSeconds(false);
                                }
                              }}
                              value={distance}
                              setValue={setDistance}
                              items={uniqueDistances.map(d => ({ label: d, value: d }))}
                              placeholder="Distance"
                              zIndex={1000}
                            />
                          </View>
                          <View style={{ width: 110 }}>
                            <DropDownPicker
                              open={openDistanceUnit}
                              setOpen={setOpenDistanceUnit}
                              value={distanceUnit}
                              setValue={setDistanceUnit}
                              items={[
                                { label: 'meters', value: 'meters' },
                                { label: 'miles', value: 'miles' },
                              ]}
                              placeholder="Unit"
                              zIndex={900}
                            />
                          </View>
                        </View>
                        {/* Time Inputs */}
                        <View style={styles.timeContainer}>
                            <View style={styles.timePickerContainer}>
                                <Text style={styles.timeLabel}>Hours</Text>
                                <DropDownPicker
                                    open={openHours}
                                    setOpen={(open) => {
                                        setOpenHours(open);
                                        if (open) {
                                            setOpenMember(false);
                                            setOpenPaddlingSide(false);
                                            setOpenBoatType(false);
                                            setOpenDistance(false);
                                            setOpenMinutes(false);
                                            setOpenSeconds(false);
                                        }
                                    }}
                                    value={hours}
                                    setValue={setHours}
                                    items={Array.from({ length: 24 }, (_, i) => ({ label: `${i}`, value: i }))}
                                    placeholder="Hours"
                                    style={{ width: 80, marginBottom: 0 }}
                                    zIndex={900}
                                />
                            </View>
                            <View style={styles.timePickerContainer}>
                                <Text style={styles.timeLabel}>Minutes</Text>
                                <DropDownPicker
                                    open={openMinutes}
                                    setOpen={(open) => {
                                        setOpenMinutes(open);
                                        if (open) {
                                            setOpenMember(false);
                                            setOpenPaddlingSide(false);
                                            setOpenBoatType(false);
                                            setOpenDistance(false);
                                            setOpenHours(false);
                                            setOpenSeconds(false);
                                        }
                                    }}
                                    value={minutes}
                                    setValue={setMinutes}
                                    items={Array.from({ length: 60 }, (_, i) => ({ label: `${i}`, value: i }))}
                                    placeholder="Minutes"
                                    style={{ width: 80, marginBottom: 0 }}
                                    zIndex={800}
                                />
                            </View>
                            <View style={styles.timePickerContainer}>
                                <Text style={styles.timeLabel}>Seconds</Text>
                                <DropDownPicker
                                    open={openSeconds}
                                    setOpen={(open) => {
                                        setOpenSeconds(open);
                                        if (open) {
                                            setOpenMember(false);
                                            setOpenPaddlingSide(false);
                                            setOpenBoatType(false);
                                            setOpenDistance(false);
                                            setOpenHours(false);
                                            setOpenMinutes(false);
                                        }
                                    }}
                                    value={seconds}
                                    setValue={setSeconds}
                                    items={Array.from({ length: 60 }, (_, i) => ({ label: `${i}`, value: i }))}
                                    placeholder="Seconds"
                                    style={{ width: 80, marginBottom: 0 }}
                                    zIndex={700}
                                />
                            </View>
                        </View>
                        {/* Submit Button */}
                        <Button
                            mode="contained"
                            style={[styles.submitButton, { backgroundColor: isSubmitEnabled ? '#007BFF' : '#ccc', width: '100%', minWidth: 200 }]}
                            onPress={handleTimeTrialSubmission}
                            disabled={!isSubmitEnabled}
                            labelStyle={{ fontSize: 18, fontWeight: 'bold', width: '100%' }}
                            contentStyle={{ width: '100%' }}
                        >
                            Submit
                        </Button>
                    </View>
                </ScrollView>
            </TouchableWithoutFeedback>
        </SafeAreaView>
    );
}
const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 20,
    },
    formContainer: {
        width: '90%',
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 16,
        marginVertical: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    absoluteBackButton: {
        position: 'absolute',
        top: 50, // Move lower to avoid status bar/dynamic island
        left: 10,
        zIndex: 9999,
        backgroundColor: 'transparent',
        padding: 4,
    },
    picker: {
        width: '100%',
        height: 50,
        marginBottom: 12,
    },
    searchInput: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 5,
        padding: 8,
        marginVertical: 10,
        width: '100%',
    },
    timeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: 16,
    },
    timePickerContainer: {
        flex: 1,
        alignItems: 'center',
    },
    timeLabel: {
        fontWeight: 'bold',
        marginBottom: 4,
    },
    timePicker: {
        width: 80,
        height: 44,
    },
    submitButton: {
        marginTop: 24,
        paddingVertical: 14,
        borderRadius: 6,
        alignItems: 'center',
        width: '100%',
        minWidth: 200,
        alignSelf: 'center',
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 24,
        width: '80%',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 5,
    },
    modalButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 5,
    },
});

export default AddOfficialTimeTrialScreen;
