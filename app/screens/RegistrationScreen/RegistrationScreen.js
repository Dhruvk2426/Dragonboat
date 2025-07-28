import React, { useState } from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View, StyleSheet, Modal, Pressable } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, setDoc, doc } from 'firebase/firestore';
import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';

export default function RegistrationScreen({ navigation }) {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [confirmEmail, setConfirmEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [weight, setWeight] = useState('');
    const [weightUnit, setWeightUnit] = useState('kg');
    const [preferredPaddlingSide, setPreferredPaddlingSide] = useState(null);
    const [gender, setGender] = useState('');
    const [isParadragons, setIsParadragons] = useState(false);
    const [isCancerSurvivor, setIsCancerSurvivor] = useState(false);
    const [loading, setLoading] = useState(false);
    const [weightUnitModalVisible, setWeightUnitModalVisible] = useState(false);
    const [paddlingSideModalVisible, setPaddlingSideModalVisible] = useState(false);
    const [genderModalVisible, setGenderModalVisible] = useState(false);
    const auth = FIREBASE_AUTH;

    const onFooterLinkPress = () => {
        navigation.navigate('Login');
    };

    const validateEmail = (email) => {
        const re = /\S+@\S+\.\S+/;
        return re.test(email);
    };

    const validateDateOfBirth = (dob) => {
        if (!dob) return false;
        const parts = dob.split('/');
        if (parts.length !== 3) return false;
        const month = parseInt(parts[0], 10);
        const day = parseInt(parts[1], 10);
        const year = parseInt(parts[2], 10);
        const dobDate = new Date(year, month - 1, day);
        const currentDate = new Date();
        return dobDate <= currentDate;
    };

    const onRegisterPress = async () => {
        if (password !== confirmPassword) {
            alert("Passwords don't match.");
            return;
        }

        if (password.length < 8) {
            alert("Password must be at least 8 characters long.");
            return;
        }

        if (email !== confirmEmail) {
            alert("Emails don't match.");
            return;
        }

        if (!validateEmail(email)) {
            alert("Please enter a valid email address.");
            return;
        }

        if (!validateDateOfBirth(dateOfBirth)) {
            alert("Date of Birth cannot be in the future.");
            return;
        }

        if (!dateOfBirth) {
            alert("Please enter your Date of Birth.");
            return;
        }

        if (!weight) {
            alert("Please enter your Weight.");
            return;
        }

        setLoading(true);
        try {
            const response = await createUserWithEmailAndPassword(auth, email, password);
            console.log(response);
            const usersCollection = collection(FIREBASE_DB, 'Users');
            const docData = {
                id: response.user.uid,
                fullname: fullName,
                email: email.toLowerCase(),
                dateOfBirth: dateOfBirth,
                weight: weight,
                weightUnit: weightUnit,
                preferredPaddlingSide: preferredPaddlingSide,
                gender: gender,
                isParadragons: isParadragons,
                isCancerSurvivor: isCancerSurvivor,
                paddler: [],
                treasurer: [],
                coach: [],
                assist_coach: [],
            };
            
            await setDoc(doc(FIREBASE_DB, 'Users', email.toLowerCase()), docData);

            navigation.navigate('Login');
        } catch (error) {
            console.log(error);
            alert('Error registering. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const toggleParadragons = () => {
        setIsParadragons(!isParadragons);
    };

    const toggleCancerSurvivor = () => {
        setIsCancerSurvivor(!isCancerSurvivor);
    };

    const selectWeightUnit = (unit) => {
        setWeightUnit(unit);
        setWeightUnitModalVisible(false);
    };

    const selectPreferredPaddlingSide = (side) => {
        setPreferredPaddlingSide(side);
        setPaddlingSideModalVisible(false);
    };

    const selectGender = (selectedGender) => {
        setGender(selectedGender);
        setGenderModalVisible(false);
    };

    const openWeightUnitModal = () => {
        setWeightUnitModalVisible(true);
    };

    const openPaddlingSideModal = () => {
        setPaddlingSideModalVisible(true);
    };

    const openGenderModal = () => {
        setGenderModalVisible(true);
    };

    return (
        <View style={styles.container}>
            <KeyboardAwareScrollView
                style={{ flex: 1, width: '100%' }}
                keyboardShouldPersistTaps="always">
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder='Full Name'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setFullName(text)}
                        value={fullName}
                        autoCapitalize="none"
                    />
                </View>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder='Email'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setEmail(text)}
                        value={email}
                        autoCapitalize="none"
                    />
                </View>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder='Confirm Email'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setConfirmEmail(text)}
                        value={confirmEmail}
                        autoCapitalize="none"
                    />
                </View>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder='Password'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setPassword(text)}
                        value={password}
                        secureTextEntry
                        autoCapitalize="none"
                    />
                </View>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder='Confirm Password'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setConfirmPassword(text)}
                        value={confirmPassword}
                        secureTextEntry
                        autoCapitalize="none"
                    />
                </View>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder='Date of Birth (MM/DD/YYYY)'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setDateOfBirth(text)}
                        value={dateOfBirth}
                        autoCapitalize="none"
                    />
                </View>
                <View style={styles.inputContainer}>
                    <View style={styles.rowContainer}>
                        <TextInput
                            style={[styles.input, styles.weightInput]}
                            placeholder='Weight'
                            placeholderTextColor="#aaaaaa"
                            onChangeText={(text) => setWeight(text)}
                            value={weight}
                            keyboardType="numeric"
                            autoCapitalize="none"
                        />
                        <TouchableOpacity
                            style={styles.dropdownButton}
                            onPress={openWeightUnitModal}>
                            <Text>{weightUnit}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={weightUnitModalVisible}
                    onRequestClose={() => setWeightUnitModalVisible(false)}>
                    <View style={styles.modalBackground}>
                        <View style={styles.modalContent}>
                            <Pressable
                                style={styles.modalCloseButton}
                                onPress={() => setWeightUnitModalVisible(false)}>
                                <Ionicons name="close-circle" size={24} color="black" />
                            </Pressable>
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectWeightUnit('kg')}>
                                <Text>kg</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectWeightUnit('lbs')}>
                                <Text>lbs</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Preferred Paddling Side</Text>
                    <View style={styles.rowContainer}>
                        <TouchableOpacity
                            style={styles.dropdownButton}
                            onPress={openPaddlingSideModal}>
                            <Text>{preferredPaddlingSide || 'Select Side'}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={paddlingSideModalVisible}
                    onRequestClose={() => setPaddlingSideModalVisible(false)}>
                    <View style={styles.modalBackground}>
                        <View style={styles.modalContent}>
                            <Pressable
                                style={styles.modalCloseButton}
                                onPress={() => setPaddlingSideModalVisible(false)}>
                                <Ionicons name="close-circle" size={24} color="black" />
                            </Pressable>
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectPreferredPaddlingSide('Left')}>
                                <Text>Left</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectPreferredPaddlingSide('Right')}>
                                <Text>Right</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
                
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Gender</Text>
                    <TouchableOpacity
                        style={styles.dropdownButton}
                        onPress={openGenderModal}>
                        <Text>{gender || 'Select Gender'}</Text>
                    </TouchableOpacity>
                </View>

                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={genderModalVisible}
                    onRequestClose={() => setGenderModalVisible(false)}>
                    <View style={styles.modalBackground}>
                        <View style={styles.modalContent}>
                            <Pressable
                                style={styles.modalCloseButton}
                                onPress={() => setGenderModalVisible(false)}>
                                <Ionicons name="close-circle" size={24} color="black" />
                            </Pressable>
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectGender('Male')}>
                                <Text>Male</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectGender('Female')}>
                                <Text>Female</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectGender('Other')}>
                                <Text>Other</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>

                <View style={styles.checkboxContainer}>
                    <TouchableOpacity
                        style={styles.checkbox}
                        onPress={toggleParadragons}>
                        {isParadragons && <Ionicons name="checkmark" size={24} color="black" />}
                    </TouchableOpacity>
                    <Text style={styles.checkboxLabel}>ParaDragons</Text>
                </View>

                <View style={styles.checkboxContainer}>
                    <TouchableOpacity
                        style={styles.checkbox}
                        onPress={toggleCancerSurvivor}>
                        {isCancerSurvivor && <Ionicons name="checkmark" size={24} color="black" />}
                    </TouchableOpacity>
                    <Text style={styles.checkboxLabel}>Cancer Survivor</Text>
                </View>

                <TouchableOpacity style={styles.button} onPress={onRegisterPress}>
                    {loading ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.buttonText}>Register</Text>}
                </TouchableOpacity>
                <TouchableOpacity onPress={onFooterLinkPress}>
                    <Text style={styles.footerText}>Already have an account? Login</Text>
                </TouchableOpacity>
            </KeyboardAwareScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
        justifyContent: 'center',
        padding: 16,
    },
    inputContainer: {
        marginBottom: 16,
    },
    input: {
        height: 40,
        borderColor: '#dddddd',
        borderBottomWidth: 1,
        fontSize: 16,
        paddingHorizontal: 8,
    },
    label: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    rowContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    weightInput: {
        flex: 1,
    },
    dropdownButton: {
        height: 40,
        borderColor: '#dddddd',
        borderBottomWidth: 1,
        justifyContent: 'center',
        paddingHorizontal: 8,
    },
    modalBackground: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: 300,
        backgroundColor: '#ffffff',
        borderRadius: 10,
        padding: 16,
        alignItems: 'center',
    },
    modalCloseButton: {
        alignSelf: 'flex-end',
    },
    modalItem: {
        paddingVertical: 10,
        width: '100%',
        alignItems: 'center',
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderColor: '#dddddd',
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    checkboxLabel: {
        fontSize: 16,
    },
    button: {
        backgroundColor: '#007bff',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 16,
    },
    buttonText: {
        color: '#ffffff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    footerText: {
        color: '#007bff',
        fontSize: 16,
        textAlign: 'center',
    },
});
