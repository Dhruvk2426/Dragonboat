import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, TextInput, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';
import { doc, collection, addDoc, getDocs, getDoc } from 'firebase/firestore';

const AddOfficialTimeTrialScreen = ({ route, navigation }) => {
    const { date, distance, distanceUnit, clubName } = route.params;

    const [showBoatTypeDropdown, setShowBoatTypeDropdown] = useState(false);
    const [boatType, setBoatType] = useState(null);
    const boatTypes = ["OC1", "OC2", "V1", "PERG"];

    const [hours, setHours] = useState(0);
    const [minutes, setMinutes] = useState(0);
    const [seconds, setSeconds] = useState(0);

    const [paddlingSide, setPaddlingSide] = useState(null);
    const paddlingSides = ["Left", "Right"];
    const [showPaddlingSideDropdown, setShowPaddlingSideDropdown] = useState(false);

    const [members, setMembers] = useState([]);
    const [filteredMembers, setFilteredMembers] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [selectedMember, setSelectedMember] = useState(null);
    const [showMemberDropdown, setShowMemberDropdown] = useState(false);

    const toggleBoatTypeDropdown = () => {
        setShowBoatTypeDropdown(!showBoatTypeDropdown);
    };

    const togglePaddlingSideDropdown = () => {
        setShowPaddlingSideDropdown(!showPaddlingSideDropdown);
    };

    const toggleMemberDropdown = () => {
        setShowMemberDropdown(!showMemberDropdown);
    };

    const selectBoatType = (type) => {
        setBoatType(type);
        setShowBoatTypeDropdown(false);
        if (type === 'V1') {
            setPaddlingSide(null);
        }
    };

    const selectPaddlingSide = (side) => {
        setPaddlingSide(side);
        setShowPaddlingSideDropdown(false);
    };

    const selectMember = (member) => {
        setSelectedMember(member);
        setShowMemberDropdown(false);
    };

    const handleTimeTrialSubmission = async () => {
        const formattedTime = `${hours}:${minutes}:${seconds}`;
    
        // Get current user
        const user = FIREBASE_AUTH.currentUser;
        if (!user) {
            Alert.alert('Not Logged In', 'Please log in to submit time trials.');
            return;
        }
    
        if (!selectedMember) {
            Alert.alert('No Member Selected', 'Please select a member.');
            return;
        }
    
        try {
            // Query the Users collection to find the document with matching fullname
            const usersCollection = collection(FIREBASE_DB, 'Users');
            const usersSnapshot = await getDocs(usersCollection);
            
            // Find the user document with the matching fullname
            const userDoc = usersSnapshot.docs.find(doc => doc.data().fullname === selectedMember.fullname);
    
            if (!userDoc) {
                Alert.alert('Member Not Found', 'Selected member not found in the Users collection.');
                return;
            }
    
            // Reference the timeTrials subcollection for the selected member
            const memberDocRef = doc(FIREBASE_DB, 'Users', userDoc.id);
            const timeTrialsCollection = collection(memberDocRef, 'timeTrials');
            const docData = {
                boatType,
                distance,
                distanceUnit,
                time: formattedTime,
                date, // Use the date directly
                paddlingSide,
                TTtype: "Official",
            };
    
            await addDoc(timeTrialsCollection, docData);
            Alert.alert('Success', 'Time trial data submitted successfully!');
        } catch (error) {
            console.log(error);
            Alert.alert('Submission Error', 'There was an error submitting your time trial data.');
        }
    };
        

    const isSubmitEnabled = boatType && (hours > 0 || minutes > 0 || seconds > 0) && selectedMember;

    const fetchMembers = async () => {
        try {
            console.log(`Fetching members for club: ${clubName}`);  // Debugging clubName
    
            // Create a reference to the club document using the club name
            const clubQuery = collection(FIREBASE_DB, 'Clubs');
            const clubSnapshot = await getDocs(clubQuery);
            const clubDoc = clubSnapshot.docs.find(doc => doc.data().clubName === clubName);
    
            if (!clubDoc) {
                console.error('Club not found');
                return;
            }
    
            // Reference the members collection inside the club document
            const membersCollection = collection(doc(FIREBASE_DB, 'Clubs', clubDoc.id), 'members');
            
            // Retrieve the documents in the members collection
            const membersSnapshot = await getDocs(membersCollection);
    
            console.log(`Number of member documents retrieved: ${membersSnapshot.size}`);  // Debugging number of docs
    
            // Map retrieved documents to a list of members
            const membersList = membersSnapshot.docs.map(doc => ({ fullname: doc.data().fullname }));
            console.log('Members List:', membersList);  // Debugging membersList
    
            // Update state with the retrieved member data
            setMembers(membersList);
            setFilteredMembers(membersList);
        } catch (error) {
            console.error('Error fetching members:', error);
        }
    };
    
    useEffect(() => {
        if (clubName) {
            fetchMembers();
        }
    }, [clubName]);

    useEffect(() => {
        const lowercasedFilter = searchText.toLowerCase();
        const filteredData = members.filter(member => member.fullname.toLowerCase().includes(lowercasedFilter));
        setFilteredMembers(filteredData);
    }, [searchText, members]);

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <ScrollView contentContainerStyle={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.headerText}>Date: {date}</Text>
                    <Text style={styles.headerText}>Distance: {distance} {distanceUnit}</Text>
                </View>

                <View style={styles.formContainer}>
                    {/* Boat Type Dropdown */}
                    <TouchableOpacity style={styles.dropdownTrigger} onPress={toggleBoatTypeDropdown}>
                        <Text>{boatType ? boatType : "Select Boat Type"}</Text>
                    </TouchableOpacity>
                    <Modal
                        visible={showBoatTypeDropdown}
                        animationType="slide"
                        transparent={true}
                    >
                        <View style={styles.modalContainer}>
                            {boatTypes.map((type, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={styles.dropdownItem}
                                    onPress={() => selectBoatType(type)}
                                >
                                    <Text>{type}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </Modal>

                    {/* Paddling Side Dropdown */}
                    {boatType !== 'V1' && (
                        <TouchableOpacity style={styles.dropdownTrigger} onPress={togglePaddlingSideDropdown}>
                            <Text>{paddlingSide ? paddlingSide : "Select Paddling Side"}</Text>
                        </TouchableOpacity>
                    )}
                    <Modal
                        visible={showPaddlingSideDropdown}
                        animationType="slide"
                        transparent={true}
                    >
                        <View style={styles.modalContainer}>
                            {paddlingSides.map((side, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={styles.dropdownItem}
                                    onPress={() => selectPaddlingSide(side)}
                                >
                                    <Text>{side}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </Modal>

                    {/* Member Search and Dropdown */}
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search Member"
                        value={searchText}
                        onChangeText={setSearchText}
                    />
                    <TouchableOpacity style={styles.dropdownTrigger} onPress={toggleMemberDropdown}>
                        <Text>{selectedMember ? selectedMember.fullname : "Select Member"}</Text>
                    </TouchableOpacity>
                    <Modal
                        visible={showMemberDropdown}
                        animationType="slide"
                        transparent={true}
                    >
                        <View style={styles.modalContainer}>
                            <View style={styles.dropdownContent}>
                                <ScrollView>
                                    {filteredMembers.length > 0 ? (
                                        filteredMembers.map((member, index) => (
                                            <TouchableOpacity
                                                key={index}
                                                style={styles.dropdownItem}
                                                onPress={() => selectMember(member)}
                                            >
                                                <Text style={styles.dropdownText}>{member.fullname}</Text>
                                            </TouchableOpacity>
                                        ))
                                    ) : (
                                        <Text>No members found</Text>
                                    )}
                                </ScrollView>
                            </View>
                        </View>
                    </Modal>

                    {/* Time Inputs */}
                    <View style={styles.timeContainer}>
                        <View style={styles.timePickerContainer}>
                            <Text style={styles.timeLabel}>Hours</Text>
                            <Picker
                                selectedValue={hours}
                                style={styles.timePicker}
                                onValueChange={(itemValue) => setHours(itemValue)}
                            >
                                {[...Array(24).keys()].map((num) => (
                                    <Picker.Item key={num} label={`${num}`} value={num} />
                                ))}
                            </Picker>
                        </View>
                        <View style={styles.timePickerContainer}>
                            <Text style={styles.timeLabel}>Minutes</Text>
                            <Picker
                                selectedValue={minutes}
                                style={styles.timePicker}
                                onValueChange={(itemValue) => setMinutes(itemValue)}
                            >
                                {[...Array(60).keys()].map((num) => (
                                    <Picker.Item key={num} label={`${num}`} value={num} />
                                ))}
                            </Picker>
                        </View>
                        <View style={styles.timePickerContainer}>
                            <Text style={styles.timeLabel}>Seconds</Text>
                            <Picker
                                selectedValue={seconds}
                                style={styles.timePicker}
                                onValueChange={(itemValue) => setSeconds(itemValue)}
                            >
                                {[...Array(60).keys()].map((num) => (
                                    <Picker.Item key={num} label={`${num}`} value={num} />
                                ))}
                            </Picker>
                        </View>
                    </View>

                    {/* Submit Button */}
                    <TouchableOpacity
                        style={[styles.submitButton, { backgroundColor: isSubmitEnabled ? '#007BFF' : '#ccc' }]}
                        onPress={handleTimeTrialSubmission}
                        disabled={!isSubmitEnabled}
                    >
                        <Text style={styles.submitButtonText}>Submit</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </TouchableWithoutFeedback>
    );
};

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: 20,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    },
    header: {
        marginBottom: 30,
        alignItems: 'center',
    },
    headerText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    formContainer: {
        width: '100%',
        alignItems: 'center',
    },
    dropdownTrigger: {
        width: '80%',
        height: 50,
        borderWidth: 1,
        borderColor: '#ccc',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        backgroundColor: '#fff',
        borderRadius: 5,
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    dropdownContent: {
        width: '80%',
        maxHeight: 400,
        backgroundColor: '#fff',
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ccc',
    },
    dropdownItem: {
        height: 50,
        marginVertical: 5,
        justifyContent: 'center',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#ccc',
    },
    dropdownText: {
        textAlign: 'center',
    },
    timeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        width: '100%',
    },
    timePickerContainer: {
        alignItems: 'center',
        width: '30%',
    },
    timePicker: {
        width: '100%',
        height: 150,
    },
    timeLabel: {
        marginBottom: -20,
    },
    searchInput: {
        width: '80%',
        height: 50,
        borderWidth: 1,
        borderColor: '#ccc',
        marginBottom: 20,
        backgroundColor: '#fff',
        borderRadius: 5,
        paddingHorizontal: 10,
    },
    submitButton: {
        width: '80%',
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 40,
        borderRadius: 5,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 18,
    },
});

export default AddOfficialTimeTrialScreen;
