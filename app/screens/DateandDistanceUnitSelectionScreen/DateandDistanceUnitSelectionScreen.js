import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView, Keyboard, TouchableWithoutFeedback, Alert } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import moment from 'moment-timezone';
import { collection, query, where, getDocs, getDoc, doc } from 'firebase/firestore';
import { FIREBASE_DB, FIREBASE_AUTH } from '../../firebase/config';

const DateDistanceSelectionScreen = ({ navigation }) => {
    const [distance, setDistance] = useState('');
    const [distanceUnit, setDistanceUnit] = useState('meters');
    const [showDistanceUnitDropdown, setShowDistanceUnitDropdown] = useState(false);
    const [showClubDropdown, setShowClubDropdown] = useState(false);
    const [selectedClub, setSelectedClub] = useState(null);
    const [clubOptions, setClubOptions] = useState([]);
    const [month, setMonth] = useState('');
    const [day, setDay] = useState('');
    const [year, setYear] = useState('');

    const distanceUnits = ["meters", "miles"];

    const toggleDistanceUnitDropdown = () => {
        setShowDistanceUnitDropdown(!showDistanceUnitDropdown);
    };

    const toggleClubDropdown = () => {
        setShowClubDropdown(!showClubDropdown);
    };

    const selectDistanceUnit = (unit) => {
        setDistanceUnit(unit);
        setShowDistanceUnitDropdown(false);
    };

    const selectClub = (club) => {
        setSelectedClub(club);
        setShowClubDropdown(false);
    };

    const handleNext = () => {
        // Check if all fields are filled out
        if (!month || !day || !year || !distance || !distanceUnit || !selectedClub) {
            Alert.alert('Incomplete Fields', 'Please fill out all fields.');
            return;
        }
    
        // Validate the date
        const inputDate = `${month}/${day}/${year}`;
        if (!moment(inputDate, 'MM/DD/YYYY', true).isValid()) {
            Alert.alert('Invalid Date', 'Please enter a valid date in the format MM/DD/YYYY.');
            return;
        }
    
        const currentDate = moment().startOf('day'); // Start of the current day for comparison
        const selectedDate = moment(inputDate, 'MM/DD/YYYY').startOf('day');
        if (selectedDate.isAfter(currentDate)) {
            Alert.alert('Future Date', 'Please select a date that is not in the future.');
            return;
        }
    
        // Navigate to the next screen
        navigation.navigate('AddOfficialTimeTrial', {
            date: selectedDate.format('MM/DD/YYYY'),
            distance,
            distanceUnit,
            clubName: selectedClub || 'Not Selected' // Ensure clubName is always a string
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

                const userDocRef = doc(FIREBASE_DB, 'Users', user.email);
                const userDoc = await getDoc(userDocRef);
                const userData = userDoc.data();

                if (!userData) {
                    console.log("No user data found.");
                    return;
                }

                const clubCodes = [...(userData.coach || []), ...(userData.assistant_coach || [])];
                console.log("Club codes:", clubCodes);

                if (clubCodes.length === 0) {
                    console.log("No clubs found for this user.");
                    return;
                }

                const clubsCollection = collection(FIREBASE_DB, 'Clubs');
                const clubQueries = clubCodes.map(code => getDoc(doc(clubsCollection, code)));
                const clubDocs = await Promise.all(clubQueries);

                const clubs = clubDocs.map(doc => {
                    if (doc.exists()) {
                        return doc.data().clubName;
                    }
                    return null;
                }).filter(name => name !== null);

                console.log("Clubs:", clubs);

                if (clubs.length > 0) {
                    setClubOptions(clubs);
                    if (clubs.length === 1) {
                        setSelectedClub(clubs[0]);
                    }
                } else {
                    Alert.alert('No Clubs Found', 'You are not a coach or assistant coach for any clubs.');
                }
            } catch (error) {
                console.error("Error fetching user clubs:", error);
            }
        };

        fetchUserClubs();
    }, []);

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <ScrollView contentContainerStyle={styles.container}>
                {/* Club Selection */}
                <View style={styles.clubContainer}>
                    <View style={styles.clubLabelContainer}>
                        <Text style={styles.clubLabel}>Select Club:</Text>
                        <TouchableOpacity style={styles.dropdownTrigger} onPress={toggleClubDropdown}>
                            <Text>{selectedClub || "Select Club"}</Text>
                        </TouchableOpacity>
                        <Modal
                            visible={showClubDropdown}
                            animationType="slide"
                            transparent={true}
                        >
                            <View style={styles.modalContainer}>
                                {clubOptions.map((club, index) => (
                                    <TouchableOpacity
                                        key={index}
                                        style={styles.dropdownItem}
                                        onPress={() => selectClub(club)}
                                    >
                                        <Text>{club}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </Modal>
                    </View>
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
                <View style={styles.distanceContainer}>
                    <TextInput
                        style={styles.distanceInput}
                        placeholder="Enter Distance"
                        keyboardType="numeric"
                        value={distance}
                        onChangeText={setDistance}
                    />
                    <TouchableOpacity style={styles.dropdownTriggerSmall} onPress={toggleDistanceUnitDropdown}>
                        <Text>{distanceUnit ? distanceUnit : "Unit"}</Text>
                    </TouchableOpacity>
                    <Modal
                        visible={showDistanceUnitDropdown}
                        animationType="slide"
                        transparent={true}
                    >
                        <View style={styles.modalContainer}>
                            {distanceUnits.map((unit, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={styles.dropdownItem}
                                    onPress={() => selectDistanceUnit(unit)}
                                >
                                    <Text>{unit}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </Modal>
                </View>

                <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                    <Text style={styles.nextButtonText}>Next</Text>
                </TouchableOpacity>
            </ScrollView>
        </TouchableWithoutFeedback>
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
    nextButtonText: {
        color: '#fff',
        fontSize: 18,
    },
});

export default DateDistanceSelectionScreen;
