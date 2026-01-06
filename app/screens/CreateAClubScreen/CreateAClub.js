import React, { useState, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';

// ...existing code...
import * as Clipboard from 'expo-clipboard';
import { FIREBASE_DB, FIREBASE_AUTH } from '../../firebase/config'; // Assuming you have a Firebase config
import { doc, setDoc, getDoc, updateDoc, arrayUnion, query, where, getDocs, collection } from 'firebase/firestore';

const CreateAClubScreen = ({ navigation }) => {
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
            title: 'Create a Club',
        });
    }, [navigation]);
    const [clubName, setClubName] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [contactPhone, setContactPhone] = useState('');
    const [websiteUrl, setWebsiteUrl] = useState('');
    const [confirmEmail, setConfirmEmail] = useState('');
    const [clubCode, setClubCode] = useState('');
    const [loading, setLoading] = useState(false);

    // Generate a unique 2-letter + 2-number code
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

    // Use lowercase field names for search and storage
    const isClubNameAndPostalCodeUnique = async (name, postalCode) => {
        const clubCollectionRef = collection(FIREBASE_DB, 'Clubs');
        const q = query(
            clubCollectionRef,
            where('clubNameLower', '==', name.toLowerCase()),
            where('postalCode', '==', postalCode.replace(/\s/g, '').toLowerCase())
        );
        try {
            const querySnapshot = await getDocs(q);
            return querySnapshot.empty;
        } catch (err) {
            console.error('Error checking club uniqueness:', err);
            return false;
        }
    };

    const handleCreateClub = async () => {
        if (loading) return;
        if (!clubName || !postalCode || !contactEmail || !confirmEmail) {
            Alert.alert('Missing Fields', 'Please fill in all mandatory fields.');
            return;
        }
        if (contactEmail.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
            Alert.alert('Emails do not match', 'Please make sure the email addresses match.');
            return;
        }
        setLoading(true);
        try {
            // Check for valid logged-in user and email
            const user = FIREBASE_AUTH.currentUser;
            if (!user || !user.email || !user.email.includes('@')) {
                setLoading(false);
                Alert.alert('Error', 'No valid user is logged in. Please log in again.');
                return;
            }
            const userEmail = user.email;
            const userUid = user.uid;
            const normalizedClubName = clubName.trim().toLowerCase();
            const cleanedPostalCode = postalCode.replace(/\s/g, '').toLowerCase();
            const isUnique = await isClubNameAndPostalCodeUnique(normalizedClubName, cleanedPostalCode);
            if (!isUnique) {
                setLoading(false);
                Alert.alert('This Club Already Exists');
                return;
            }
            // Generate a unique club code
            let code;
            let isCodeUnique = false;
            let attempts = 0;
            while (!isCodeUnique && attempts < 20) {
                code = generateClubCode();
                const clubDocRef = doc(FIREBASE_DB, 'Clubs', code);
                const clubDoc = await getDoc(clubDocRef);
                isCodeUnique = !clubDoc.exists();
                attempts++;
            }
            if (!isCodeUnique) {
                setLoading(false);
                Alert.alert('Error', 'Could not generate a unique club code. Please try again.');
                return;
            }
            // Prepare all club info for Firestore
            const trimmedClubName = clubName.trim();
            const cleanedContactEmail = contactEmail.replace(/\s/g, '');
            const cleanedContactPhone = contactPhone.replace(/\s/g, '');
            const cleanedWebsiteUrl = websiteUrl.trim().replace(/\s/g, '');
            const clubData = {
                clubName: trimmedClubName,
                clubNameLower: normalizedClubName, // for search
                postalCode: cleanedPostalCode,
                contactEmail: cleanedContactEmail,
                contactPhone: cleanedContactPhone,
                websiteUrl: cleanedWebsiteUrl || '',
                clubCode: code,
                createdAt: new Date().toISOString(),
                createdBy: userEmail,
            };
            // Save club to Firestore
            const clubDocRef = doc(FIREBASE_DB, 'Clubs', code);
            await setDoc(clubDocRef, clubData);
            // Add the creator as a member in the subcollection 'members' (use email as doc ID)
            const memberRef = doc(collection(clubDocRef, 'members'), userEmail);
            // Get user full name from Users collection where UID is the email and field is fullname
            const userDocRef = doc(FIREBASE_DB, 'Users', userEmail);
            const userDoc = await getDoc(userDocRef);
            let userFullname = '';
            if (userDoc.exists()) {
                userFullname = userDoc.data().fullname || '';
            }
            const memberData = {
                email: userEmail,
                fullname: userFullname
            };
            await setDoc(memberRef, memberData);
            // Optionally update user's paddler/coach arrays if needed
            try {
                await updateDoc(userDocRef, {
                    paddler: arrayUnion(code),
                    coach: arrayUnion(code)
                });
            } catch (e) {
                // If paddler/coach fields don't exist, ignore
                console.warn('Could not update paddler/coach arrays:', e);
            }
            setClubCode(code); // Set code after successful creation
            setClubName('');
            setPostalCode('');
            setContactEmail('');
            setContactPhone('');
            setWebsiteUrl('');
            setConfirmEmail('');
            Alert.alert(
                'Success',
                `Club created successfully!\n\nShare this club code (${code}) with your members so they can join your club.`
            );
        } catch (error) {
            console.error('Error creating club:', error);
            Alert.alert('Error', 'Failed to create club. Please try again later.');
        } finally {
            setLoading(false);
        }
    };

    const copyClubCode = () => {
        Clipboard.setStringAsync(clubCode);
        Alert.alert('Code Copied', 'Club code copied to clipboard!');
    };

    // Debug: Show current Firebase user info
    const showCurrentUserInfo = () => {
        const user = FIREBASE_AUTH.currentUser;
        if (!user) {
            Alert.alert('No user logged in', 'FIREBASE_AUTH.currentUser is null');
            return;
        }
        Alert.alert('Current User Info',
            `Email: ${user.email || 'N/A'}\nUID: ${user.uid || 'N/A'}\nProvider: ${user.providerId || 'N/A'}\nVerified: ${user.emailVerified}`
        );
    };

    return (
        <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView
                contentContainerStyle={styles.container}
                keyboardShouldPersistTaps="handled"
            >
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
                    <Text style={styles.clubCode} selectable>{clubCode ? clubCode : '----'}</Text>
                    {clubCode ? (
                        <TouchableOpacity style={styles.copyButton} onPress={copyClubCode}>
                            <Text style={styles.copyButtonText}>Copy Code</Text>
                        </TouchableOpacity>
                    ) : null}
                </View>
                <TouchableOpacity
                    style={[styles.submitButton, loading && { opacity: 0.6 }]}
                    onPress={handleCreateClub}
                    disabled={loading}
                >
                    <Text style={styles.submitButtonText}>{loading ? 'Creating...' : 'Create Club'}</Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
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
