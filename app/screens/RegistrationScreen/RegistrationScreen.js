import React, { useState } from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View, StyleSheet, Modal, Pressable, Keyboard, TouchableWithoutFeedback, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
    // Error states for each field
    const [fullNameError, setFullNameError] = useState('');
    const [emailError, setEmailError] = useState('');
    const [confirmEmailError, setConfirmEmailError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [confirmPasswordError, setConfirmPasswordError] = useState('');
    // DOB dropdowns
    const [dobMonth, setDobMonth] = useState('');
    const [dobDay, setDobDay] = useState('');
    const [dobYear, setDobYear] = useState('');
    const [dobDropdownType, setDobDropdownType] = useState(null); // 'month' | 'day' | 'year' | null
    const [weight, setWeight] = useState('');
    const [weightUnit, setWeightUnit] = useState('lbs');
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

    // Per-field validation handlers
    const handleFullNameBlur = () => {
        setFullNameError(fullName.trim() ? '' : 'Full Name is required');
    };
    const handleEmailBlur = () => {
        if (!email.trim()) setEmailError('Email is required');
        else if (!validateEmail(email)) setEmailError('Invalid email address');
        else setEmailError('');
    };
    const handleConfirmEmailBlur = () => {
        if (!confirmEmail.trim()) setConfirmEmailError('Confirm Email is required');
        else if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) setConfirmEmailError('Emails do not match');
        else setConfirmEmailError('');
    };
    const handlePasswordBlur = () => {
        if (!password) setPasswordError('Password is required');
        else if (password.length < 8) setPasswordError('Password must be at least 8 characters');
        else setPasswordError('');
    };
    const handleConfirmPasswordBlur = () => {
        if (!confirmPassword) setConfirmPasswordError('Confirm Password is required');
        else if (password !== confirmPassword) setConfirmPasswordError('Passwords do not match');
        else setConfirmPasswordError('');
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
        if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
            alert("Emails don't match.");
            return;
        }
        if (!validateEmail(email)) {
            alert("Please enter a valid email address.");
            return;
        }
        const dobString = dobMonth && dobDay && dobYear ? `${dobMonth.padStart(2, '0')}/${dobDay.padStart(2, '0')}/${dobYear}` : '';
        if (!validateDateOfBirth(dobString)) {
            alert("Date of Birth cannot be in the future.");
            return;
        }
        if (!dobString) {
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
                dateOfBirth: dobString,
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
            if (error.code === 'auth/email-already-in-use') {
                alert('User already exists with this email. Please login or use a different email.');
            } else {
                alert('Error registering. Please try again.');
            }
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
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top','bottom']}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Full Name <Text style={{color:'red'}}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        placeholder='Full Name*'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setFullName(text)}
                        value={fullName}
                        autoCapitalize="none"
                        onBlur={handleFullNameBlur}
                    />
                    {fullNameError ? <Text style={styles.errorText}>{fullNameError}</Text> : null}
                </View>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Email <Text style={{color:'red'}}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        placeholder='Email*'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setEmail(text)}
                        value={email}
                        autoCapitalize="none"
                        onBlur={handleEmailBlur}
                    />
                    {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
                </View>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Confirm Email <Text style={{color:'red'}}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        placeholder='Confirm Email*'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setConfirmEmail(text)}
                        value={confirmEmail}
                        autoCapitalize="none"
                        onBlur={handleConfirmEmailBlur}
                    />
                    {confirmEmailError ? <Text style={styles.errorText}>{confirmEmailError}</Text> : null}
                </View>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Password <Text style={{color:'red'}}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        placeholder='Password*'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setPassword(text)}
                        value={password}
                        secureTextEntry
                        autoCapitalize="none"
                        onBlur={handlePasswordBlur}
                    />
                    {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
                </View>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Confirm Password <Text style={{color:'red'}}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        placeholder='Confirm Password*'
                        placeholderTextColor="#aaaaaa"
                        onChangeText={(text) => setConfirmPassword(text)}
                        value={confirmPassword}
                        secureTextEntry
                        autoCapitalize="none"
                        onBlur={handleConfirmPasswordBlur}
                    />
                    {confirmPasswordError ? <Text style={styles.errorText}>{confirmPasswordError}</Text> : null}
                </View>
                {/* DOB Dropdowns */}
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Date of Birth <Text style={{color:'red'}}>*</Text></Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <TouchableOpacity
                            style={[styles.input, { flex: 1, marginRight: 6, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' }]}
                            onPress={() => setDobDropdownType('month')}
                        >
                            <Text style={{ color: dobMonth ? 'black' : '#888', fontSize: 16 }}>{dobMonth || 'Month'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.input, { flex: 1, marginRight: 6, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' }]}
                            onPress={() => setDobDropdownType('day')}
                        >
                            <Text style={{ color: dobDay ? 'black' : '#888', fontSize: 16 }}>{dobDay || 'Day'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.input, { flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' }]}
                            onPress={() => setDobDropdownType('year')}
                        >
                            <Text style={{ color: dobYear ? 'black' : '#888', fontSize: 16 }}>{dobYear || 'Year'}</Text>
                        </TouchableOpacity>
                    </View>
                    {/* End DOB row */}
                </View>
                {/* DOB Modal */}
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={!!dobDropdownType}
                    onRequestClose={() => setDobDropdownType(null)}
                >
                    <View style={styles.modalBackground}>
                        <View style={styles.modalContent}>
                            <Pressable
                                style={styles.modalCloseButton}
                                onPress={() => setDobDropdownType(null)}>
                                <Ionicons name="close-circle" size={24} color="black" />
                            </Pressable>
                            <ScrollView style={{ maxHeight: 300, width: '100%' }}>
                                {dobDropdownType === 'month' &&
                                    [...Array(12)].map((_, i) => {
                                        const month = (i + 1).toString().padStart(2, '0');
                                        return (
                                            <TouchableOpacity
                                                key={month}
                                                style={styles.modalItem}
                                                onPress={() => { setDobMonth(month); setDobDropdownType(null); }}
                                            >
                                                <Text>{month}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                {dobDropdownType === 'day' &&
                                    [...Array(31)].map((_, i) => {
                                        const day = (i + 1).toString().padStart(2, '0');
                                        return (
                                            <TouchableOpacity
                                                key={day}
                                                style={styles.modalItem}
                                                onPress={() => { setDobDay(day); setDobDropdownType(null); }}
                                            >
                                                <Text>{day}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                {dobDropdownType === 'year' &&
                                    [...Array(100)].map((_, i) => {
                                        const year = (new Date().getFullYear() - i).toString();
                                        return (
                                            <TouchableOpacity
                                                key={year}
                                                style={styles.modalItem}
                                                onPress={() => { setDobYear(year); setDobDropdownType(null); }}
                                            >
                                                <Text>{year}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                            </ScrollView>
                        </View>
                    </View>
                </Modal>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Weight <Text style={{color:'red'}}>*</Text></Text>
                    <View style={styles.rowContainer}>
                        <TextInput
                            style={[styles.input, styles.weightInput]}
                            placeholder='Weight*'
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
                                onPress={() => selectWeightUnit('lbs')}>
                                <Text>lbs</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectWeightUnit('kg')}>
                                <Text>kg</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Preferred Paddling Side <Text style={{color:'red'}}>*</Text></Text>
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
                            <TouchableOpacity
                                style={styles.modalItem}
                                onPress={() => selectPreferredPaddlingSide('Both')}>
                                <Text>Both</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Gender <Text style={{color:'red'}}>*</Text></Text>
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
                <View style={styles.checkboxRow}>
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
                </View>
                {/* Register button always visible, gray if not all valid, blue if all valid */}
                <TouchableOpacity
                    style={[styles.button, {
                        backgroundColor:
                            (fullName && email && confirmEmail && password && confirmPassword && dobMonth && dobDay && dobYear && weight && preferredPaddlingSide && gender &&
                            !fullNameError && !emailError && !confirmEmailError && !passwordError && !confirmPasswordError)
                                ? '#007AFF'
                                : '#ccc'
                    }]}
                    onPress={onRegisterPress}
                    disabled={!(fullName && email && confirmEmail && password && confirmPassword && dobMonth && dobDay && dobYear && weight && preferredPaddlingSide && gender &&
                        !fullNameError && !emailError && !confirmEmailError && !passwordError && !confirmPasswordError)}
                >
                    {loading ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.buttonText}>Register</Text>}
                </TouchableOpacity>
                <TouchableOpacity onPress={onFooterLinkPress}>
                    <Text style={styles.footerText}>Already have an account? Login</Text>
                </TouchableOpacity>
            </ScrollView>
        </TouchableWithoutFeedback>
    </SafeAreaView>
);
}

export { RegistrationScreen };
// Styles
const styles = StyleSheet.create({
  errorText: {
    color: 'red',
    fontSize: 13,
    marginBottom: 2,
    marginLeft: 2,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 15,
  },
  input: {
    height: 48,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: '#f2f2f2',
    marginBottom: 5,
    paddingLeft: 16,
    fontSize: 16,
    color: '#000',
  },
  weightInput: {
    flex: 1,
    marginRight: 6,
  },
  dropdownButton: {
    height: 48,
    borderRadius: 5,
    backgroundColor: '#f2f2f2',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    minWidth: 80,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    width: 300,
    maxHeight: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalCloseButton: {
    alignSelf: 'flex-end',
    marginBottom: 10,
  },
  modalItem: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    width: '100%',
    alignItems: 'center',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 4,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  checkboxLabel: {
    fontSize: 16,
    color: '#333',
  },
  button: {
    backgroundColor: '#007AFF',
    marginTop: 20,
    height: 48,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footerText: {
    marginTop: 20,
    fontSize: 16,
    color: '#007AFF',
    textAlign: 'center',
  },
});
