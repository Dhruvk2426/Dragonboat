import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView, Keyboard, TouchableWithoutFeedback, Alert } from 'react-native';
import { TextInput as PaperTextInput } from 'react-native-paper';
import DropDownPicker from 'react-native-dropdown-picker';
import moment from 'moment-timezone';
import { collection, query, where, getDocs, getDoc, doc } from 'firebase/firestore';
import { FIREBASE_DB, FIREBASE_AUTH } from '../../firebase/config';

const DateDistanceSelectionScreen = ({ navigation }) => {
    useEffect(() => {
        navigation.setOptions({
            headerLeft: () => (
                <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginLeft: 10 }}>
                    <Text style={{ fontSize: 18 }}>{'< Back'}</Text>
                </TouchableOpacity>
            ),
            title: 'Date and Distance Selection',
        });
    }, [navigation]);
    const [selectedClub, setSelectedClub] = useState(null);
    const [clubOptions, setClubOptions] = useState([]); // [{id, name}]
    const [openClubDropdown, setOpenClubDropdown] = useState(false);
    const [month, setMonth] = useState('');
    const [day, setDay] = useState('');
    const [year, setYear] = useState('');

    

    const selectClub = (club) => {
        setSelectedClub(club);
        setShowClubDropdown(false);
    };

    // Define handleNext function to handle the Next button press
    const handleNext = () => {
        // Validate the date
        const inputDate = `${month}/${day}/${year}`;
        if (!moment(inputDate, 'MM/DD/YYYY', true).isValid()) {
            Alert.alert('Invalid Date', 'Please enter a valid date in the format MM/DD/YYYY.');
            return;
        }

        const currentDate = moment().startOf('day'); // Start of the current day for comparison
        const selectedDate = moment(inputDate, 'MM/DD/YYYY').startOf('day');
        const yearNum = parseInt(year, 10);
        if (isNaN(yearNum) || yearNum < 1900) {
            Alert.alert('Invalid Year', 'Year must be 1900 or later.');
            return;
        }
        if (selectedDate.isAfter(currentDate)) {
            Alert.alert('Future Date', 'Please select a date that is not in the future.');
            return;
        }

        // Find the selected club object to get its name
        const selectedClubObj = clubOptions.find(club => club.id === selectedClub);

        // Navigate to the next screen, passing both clubCode (doc ID) and clubName (display name)
        navigation.navigate('AddOfficialTimeTrial', {
            date: selectedDate.format('MM/DD/YYYY'),
            clubCode: selectedClub, // doc ID for Firestore
            clubName: selectedClubObj ? selectedClubObj.name : ''
        });
    };
    
    
    

    useEffect(() => {
        const fetchUserClubs = async () => {
            try {
                const user = FIREBASE_AUTH.currentUser;
                if (!user) {
                    console.log("No user is signed in.");
                    return;
                }
                const clubsRef = collection(FIREBASE_DB, 'Clubs');
                const q = query(clubsRef, where('createdBy', '==', user.email));
                const snapshot = await getDocs(q);
                const clubs = snapshot.docs
                    .map(doc => ({ id: doc.id, name: doc.data().clubName }))
                    .filter(club => club.name);
                console.log("Clubs:", clubs);
                setClubOptions(clubs);
                // Do not auto-select a club, let user pick
            } catch (error) {
                console.error("Error fetching user clubs:", error);
            }
        };
        fetchUserClubs();
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <TouchableOpacity style={styles.absoluteBackButton} onPress={() => navigation.goBack()}>
                <Text style={{ color: '#2196F3', fontSize: 18 }}>← Back</Text>
            </TouchableOpacity>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                {/* Club Selection */}
                <View style={styles.clubContainer}>
                    <Text style={styles.clubLabel}>Select Club:</Text>
                    <DropDownPicker
                        open={openClubDropdown}
                        setOpen={setOpenClubDropdown}
                        value={selectedClub}
                        setValue={setSelectedClub}
                        items={clubOptions.map(club => ({ label: club.name, value: club.id }))}
                        placeholder="Select Club"
                        style={{ marginBottom: 0 }}
                        zIndex={2000}
                        disabled={clubOptions.length === 0}
                    />
                </View>

                {/* Date Inputs */}
                <View style={styles.dateContainer}>
                    <Text>Date:</Text>
                    <TextInput
                        style={styles.dateInput}
                        placeholder="MM"
                        keyboardType="numeric"
                        maxLength={2}
                        value={month}
                        onChangeText={setMonth}
                    />
                    <Text style={styles.dateSeparator}>/</Text>
                    <TextInput
                        style={styles.dateInput}
                        placeholder="DD"
                        keyboardType="numeric"
                        maxLength={2}
                        value={day}
                        onChangeText={setDay}
                    />
                    <Text style={styles.dateSeparator}>/</Text>
                    <TextInput
                        style={styles.dateInput}
                        placeholder="YYYY"
                        keyboardType="numeric"
                        maxLength={4}
                        value={year}
                        onChangeText={setYear}
                    />
                </View>

                {/* Distance Input and Unit Dropdown */}

                <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                    <Text style={styles.nextButtonText}>Next</Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 20,
    },
    clubContainer: {
        width: '80%',
        marginBottom: 20,
    },
    clubLabelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    clubLabel: {
        flex: 1,
    },
    dropdownTrigger: {
        flex: 2,
        height: 50,
        borderWidth: 1,
        borderColor: '#ccc',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 10,
        paddingHorizontal: 10,
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        width: '80%',
    },
    dateInput: {
        flex: 1,
        height: 50,
        borderWidth: 1,
        borderColor: '#ccc',
        paddingHorizontal: 10,
        marginRight: 5,
    },
    dateSeparator: {
        paddingHorizontal: 5,
        alignSelf: 'center',
    },
    distanceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        width: '80%',
    },
    distanceInput: {
        flex: 1,
        height: 50,
        borderWidth: 1,
        borderColor: '#ccc',
        paddingHorizontal: 10,
    },
    dropdownTriggerSmall: {
        width: '30%',
        height: 50,
        borderWidth: 1,
        borderColor: '#ccc',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 10,
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    dropdownItem: {
        width: '80%',
        height: 50,
        marginVertical: 5,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#ccc',
    },
    nextButton: {
        width: '80%',
        height: 50,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 40,
        borderRadius: 5,
    },
    absoluteBackButton: {
        position: 'absolute',
        top: 50, // Move lower to avoid status bar/dynamic island
        left: 10,
        zIndex: 9999,
        backgroundColor: 'transparent',
        padding: 4,
    },
    nextButtonText: {
        color: '#fff',
        fontSize: 18,
    },
});

export default DateDistanceSelectionScreen;
