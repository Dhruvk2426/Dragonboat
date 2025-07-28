import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Keyboard, TouchableWithoutFeedback, Alert, Clipboard } from 'react-native';
import { FIREBASE_DB, FIREBASE_AUTH } from '../../firebase/config'; // Assuming you have a Firebase config
import { doc, setDoc, getDoc, updateDoc, arrayUnion, query, where, getDocs, collection } from 'firebase/firestore';

const CreateAClubScreen = () => {
    const [clubName, setClubName] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [contactPhone, setContactPhone] = useState('');
    const [websiteUrl, setWebsiteUrl] = useState('');
    const [confirmEmail, setConfirmEmail] = useState('');
    const [clubCode, setClubCode] = useState('');

    const generateClubCode = () => {
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const numbers = '0123456789';

        let code = '';
        for (let i = 0; i < 2; i++) {
            code += letters.charAt(Math.floor(Math.random() * letters.length));
        }
        for (let i = 0; i < 2; i++) {
            code += numbers.charAt(Math.floor(Math.random() * numbers.length));
        }
        return code;
    };

    const isClubNameAndPostalCodeUnique = async (name, postalCode) => {
        const clubCollectionRef = collection(FIREBASE_DB, 'Clubs');
        const q = query(clubCollectionRef, where('clubName', '==', name.toLowerCase()), where('postalCode', '==', postalCode.replace(/\s/g, '').toLowerCase()));
        const querySnapshot = await getDocs(q);
        return querySnapshot.empty;
    };

    const handleCreateClub = async () => {
        if (!clubName || !postalCode || !contactEmail || !confirmEmail) {
            Alert.alert('Missing Fields', 'Please fill in all mandatory fields.');
            return;
        }

        if (contactEmail !== confirmEmail) {
            Alert.alert('Emails do not match', 'Please make sure the email addresses match.');
            return;
        }

        const normalizedClubName = clubName.trim().toLowerCase();
        const cleanedPostalCode = postalCode.replace(/\s/g, '').toLowerCase();

        const isUnique = await isClubNameAndPostalCodeUnique(normalizedClubName, cleanedPostalCode);
        if (!isUnique) {
            Alert.alert('This Club Already Exists');
            return;
        }

        let code;
        let isCodeUnique = false;
        while (!isCodeUnique) {
            code = generateClubCode();
            const clubDocRef = doc(FIREBASE_DB, 'Clubs', code);
            const clubDoc = await getDoc(clubDocRef);
            isCodeUnique = !clubDoc.exists();
        }
        setClubCode(code);

        const trimmedClubName = clubName.trim();
        const cleanedContactEmail = contactEmail.replace(/\s/g, '');
        const cleanedContactPhone = contactPhone.replace(/\s/g, '');
        const cleanedWebsiteUrl = websiteUrl.trim().replace(/\s/g, '');

        const clubData = {
            clubName: normalizedClubName,
            postalCode: cleanedPostalCode,
            contactEmail: cleanedContactEmail,
            contactPhone: cleanedContactPhone,
            websiteUrl: cleanedWebsiteUrl || '',
            clubCode: code,
        };

        try {
            const clubDocRef = doc(FIREBASE_DB, 'Clubs', code);
            await setDoc(clubDocRef, clubData);

            // Get current user email from auth
            const userEmail = FIREBASE_AUTH.currentUser.email;
            const userDocRef = doc(FIREBASE_DB, 'Users', userEmail);

            // Fetch the user's fullname from the Users collection
            const userDoc = await getDoc(userDocRef);
            const userFullname = userDoc.data().fullname;

            // Update the user's paddler and coach arrays with the new club code
            await updateDoc(userDocRef, {
                paddler: arrayUnion(code),
                coach: arrayUnion(code)
            });

            // Add the user as a member of the club with 'approved' status
            const memberRef = doc(clubDocRef, 'members', userEmail);
            const memberData = {
                email: userEmail,
                fullname: userFullname, // Add fullname to member data
                status: 'approved',
                pendingDues: false,
                pendingWaiver: false
            };
            await setDoc(memberRef, memberData);

            setClubName('');
            setPostalCode('');
            setContactEmail('');
            setContactPhone('');
            setWebsiteUrl('');
            setConfirmEmail('');

            Alert.alert('Success', 'Club created successfully!');
        } catch (error) {
            console.error('Error creating club: ', error);
            Alert.alert('Error', 'Failed to create club. Please try again later.');
        }
    };

    const copyClubCode = () => {
        Clipboard.setString(clubCode);
        Alert.alert('Code Copied', 'Club code copied to clipboard!');
    };

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.container}>
                <TextInput
                    style={styles.input}
                    placeholder="Club Name *"
                    value={clubName}
                    onChangeText={setClubName}
                />
                <TextInput
                    style={styles.input}
                    placeholder="Postal Code / Zip Code *"
                    value={postalCode}
                    onChangeText={setPostalCode}
                />
                <TextInput
                    style={styles.input}
                    placeholder="Contact Email *"
                    keyboardType="email-address"
                    value={contactEmail}
                    onChangeText={setContactEmail}
                />
                <TextInput
                    style={styles.input}
                    placeholder="Confirm Email *"
                    keyboardType="email-address"
                    value={confirmEmail}
                    onChangeText={setConfirmEmail}
                />
                <TextInput
                    style={styles.input}
                    placeholder="Contact Phone Number"
                    keyboardType="phone-pad"
                    value={contactPhone}
                    onChangeText={setContactPhone}
                />
                <TextInput
                    style={styles.input}
                    placeholder="Website URL"
                    keyboardType="url"
                    value={websiteUrl}
                    onChangeText={setWebsiteUrl}
                />
                <View style={styles.clubCodeContainer}>
                    <Text style={styles.clubCodeLabel}>Club Code:</Text>
                    <Text style={styles.clubCode}>{clubCode}</Text>
                    <TouchableOpacity style={styles.copyButton} onPress={copyClubCode}>
                        <Text style={styles.copyButtonText}>Copy Code</Text>
                    </TouchableOpacity>
                </View>
                <TouchableOpacity
                    style={styles.submitButton}
                    onPress={handleCreateClub}
                >
                    <Text style={styles.submitButtonText}>Create Club</Text>
                </TouchableOpacity>
            </View>
        </TouchableWithoutFeedback>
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
    submitButton: {
        width: '100%',
        height: 50,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 5,
        marginTop: 20,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 18,
    },
    clubCodeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 20,
    },
    clubCodeLabel: {
        fontSize: 16,
        marginRight: 10,
    },
    clubCode: {
        fontSize: 16,
        fontWeight: 'bold',
        flex: 1,
    },
    copyButton: {
        backgroundColor: '#2196F3',
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderRadius: 5,
    },
    copyButtonText: {
        color: '#fff',
        fontSize: 14,
    },
});

export default CreateAClubScreen;
