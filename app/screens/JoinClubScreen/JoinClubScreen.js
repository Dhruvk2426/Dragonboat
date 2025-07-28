import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { doc, getDoc, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { FIREBASE_DB, FIREBASE_AUTH } from '../../firebase/config';

const JoinClubScreen = ({ navigation }) => {
    const [clubCode, setClubCode] = useState('');
    const [clubName, setClubName] = useState('');
    const [clubFound, setClubFound] = useState(false);

    const handleJoinClub = async () => {
        try {
            const clubRef = doc(FIREBASE_DB, 'Clubs', clubCode);
            const clubSnap = await getDoc(clubRef);

            if (clubSnap.exists()) {
                // Club found, retrieve club name
                const { clubName } = clubSnap.data();
                setClubName(clubName);
                setClubFound(true);

                // Prompt user to confirm joining
                const confirmJoin = await confirmJoinAlert(clubName);
                if (confirmJoin) {
                    // Check if the user is authenticated
                    const currentUser = FIREBASE_AUTH.currentUser;
                    if (currentUser) {
                        const currentUserEmail = currentUser.email.toLowerCase(); // Normalize email to lowercase
                        console.log('Current user email:', currentUserEmail); // Log email
                        const userRef = doc(FIREBASE_DB, 'Users', currentUserEmail);
                        const userSnap = await getDoc(userRef);

                        if (userSnap.exists()) {
                            const { fullname } = userSnap.data();
                            console.log('User fullname:', fullname);

                            // Add user as a member of the club
                            const memberRef = doc(clubRef, 'members', currentUserEmail);
                            const memberData = {
                                email: currentUserEmail,
                                fullname: fullname, // Add full name here
                                status: 'pending approval',
                                pendingDues: false,
                                pendingWaiver: false
                            };

                            await setDoc(memberRef, memberData);

                            // Update user's paddler array with the new club code
                            await updateDoc(userRef, {
                                paddler: arrayUnion(clubCode)
                            });

                            Alert.alert('Joined Club', `You have successfully joined ${clubName}.`);
                            // Navigate to a success screen or home screen
                            navigation.navigate('Bottom'); // Replace with actual navigation logic
                        } else {
                            console.error('User document does not exist.');
                            Alert.alert('User Data Not Found', 'Failed to retrieve user data.');
                        }
                    } else {
                        console.error('User is not authenticated.');
                        Alert.alert('Authentication Error', 'User is not authenticated. Please log in again.');
                    }
                }
            } else {
                // Club not found
                Alert.alert('Club Not Found', 'The club code entered does not exist.');
                setClubName('');
                setClubFound(false);
            }
        } catch (error) {
            console.error('Error joining club:', error);
            Alert.alert('Error', 'Failed to join club. Please try again later.');
        }
    };

    const confirmJoinAlert = (clubName) => {
        return new Promise((resolve) => {
            Alert.alert(
                'Confirm Join',
                `Do you want to join ${clubName}?`,
                [
                    {
                        text: 'Cancel',
                        style: 'cancel',
                        onPress: () => resolve(false)
                    },
                    {
                        text: 'Join',
                        onPress: () => resolve(true)
                    }
                ],
                { cancelable: false }
            );
        });
    };

    return (
        <View style={styles.container}>
            <TextInput
                style={styles.input}
                placeholder="Enter Club Code"
                value={clubCode}
                onChangeText={setClubCode}
            />
            <TouchableOpacity
                style={styles.joinButton}
                onPress={handleJoinClub}
            >
                <Text style={styles.joinButtonText}>Join Club</Text>
            </TouchableOpacity>
            {clubFound && (
                <View style={styles.clubInfoContainer}>
                    <Text>Club Name: {clubName}</Text>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    input: {
        width: '100%',
        height: 50,
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 5,
        paddingHorizontal: 10,
        marginBottom: 20,
    },
    joinButton: {
        width: '100%',
        height: 50,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 5,
    },
    joinButtonText: {
        color: '#fff',
        fontSize: 18,
    },
    clubInfoContainer: {
        marginTop: 20,
    },
});

export default JoinClubScreen;
