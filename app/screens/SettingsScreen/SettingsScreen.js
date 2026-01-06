import React, { useState, useEffect } from 'react';
import { Text, View, TouchableOpacity, TextInput, ScrollView, Alert, Switch, StyleSheet, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { Menu, Portal, Modal } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import { MaterialIcons } from '@expo/vector-icons';
import { FIREBASE_DB, FIREBASE_AUTH } from '../../firebase/config';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

function SettingsScreen({ navigation }) {
    const [fullName, setFullName] = useState('');
    const [gender, setGender] = useState('');
    const [paddlingSide, setPaddlingSide] = useState('');
    const [email, setEmail] = useState('');
    const [cancerSurvivor, setCancerSurvivor] = useState(false);
    const [paradragon, setParadragon] = useState(false);
    const [genderMenuVisible, setGenderMenuVisible] = useState(false);
    const [paddlingSideMenuVisible, setPaddlingSideMenuVisible] = useState(false);
    const [weight, setWeight] = useState('');
    const [weightUnit, setWeightUnit] = useState('kg');
    const [weightUnitMenuVisible, setWeightUnitMenuVisible] = useState(false);
    const [dob, setDob] = useState('');
    // Remove dobMenuVisible, add dobDropdownType for modal
    const [dobDropdownType, setDobDropdownType] = useState(null); // 'month' | 'day' | 'year' | null
    const [dobYear, setDobYear] = useState('');
    const [dobMonth, setDobMonth] = useState('');
    const [dobDay, setDobDay] = useState('');
    const [loading, setLoading] = useState(false);
    const [editMode, setEditMode] = useState(false);

    // Helper to reset all fields from Firestore data
    const resetFieldsFromFirestore = (data) => {
        setFullName(data.fullname ?? '');
        setGender(data.gender ?? '');
        setPaddlingSide(data.preferredPaddlingSide ?? '');
        setCancerSurvivor(!!data.isCancerSurvivor);
        setParadragon(!!data.isParadragons);
        setWeight(data.weight !== undefined && data.weight !== null ? String(data.weight) : '');
        let unit = 'kg';
        if (typeof data.weightUnit === 'string' && (data.weightUnit === 'kg' || data.weightUnit === 'lbs')) {
            unit = data.weightUnit;
        }
        setWeightUnit(unit);
        setDob(data.dateOfBirth ?? '');
        if (data.dateOfBirth) {
            let dobStr = data.dateOfBirth;
            let month = '', day = '', year = '';
            if (/^\d{2}[-\/]\d{2}[-\/]\d{4}$/.test(dobStr)) {
                month = dobStr.substring(0,2);
                day = dobStr.substring(3,5);
                year = dobStr.substring(6,10);
            } else if (/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) {
                year = dobStr.substring(0,4);
                month = dobStr.substring(5,7);
                day = dobStr.substring(8,10);
            }
            setDobMonth(month);
            setDobDay(day);
            setDobYear(year);
        } else {
            setDobYear('');
            setDobMonth('');
            setDobDay('');
        }
    };

    React.useLayoutEffect(() => {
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
            title: 'Settings',
        });
    }, [navigation]);

    const [debugUserId, setDebugUserId] = useState('');
    const [debugFirestoreData, setDebugFirestoreData] = useState(null);

    useEffect(() => {
        const fetchProfile = async () => {
            setLoading(true);
            try {
                const user = FIREBASE_AUTH.currentUser;
                if (!user) return;
                setEmail(user.email);
                setDebugUserId(user.email); // Now using email as ID
                const userRef = doc(FIREBASE_DB, 'Users', user.email); // Use email as doc ID
                const userSnap = await getDoc(userRef);
                if (userSnap.exists()) {
                    const data = userSnap.data();
                    setDebugFirestoreData(data);
                    console.log('Fetched user profile:', data);
                    setFullName(data.fullname ?? '');
                    setGender(data.gender ?? '');
                    setPaddlingSide(data.preferredPaddlingSide ?? '');
                    setCancerSurvivor(!!data.isCancerSurvivor);
                    setParadragon(!!data.isParadragons);
                    setWeight(data.weight !== undefined && data.weight !== null ? String(data.weight) : '');
                    // Always use the value from Firestore if present, fallback to 'kg'. Log for debug.
                    let unit = 'kg';
                    if (typeof data.weightUnit === 'string' && (data.weightUnit === 'kg' || data.weightUnit === 'lbs')) {
                        unit = data.weightUnit;
                    }
                    setWeightUnit(unit);
                    console.log('Loaded weightUnit from Firestore:', unit);
                    setDob(data.dateOfBirth ?? '');
                    // Parse DOB immediately after fetch (support MM-DD-YYYY, MM/DD/YYYY, or YYYY-MM-DD)
                    if (data.dateOfBirth) {
                        let dobStr = data.dateOfBirth;
                        let month = '', day = '', year = '';
                        if (/^\d{2}[-\/]\d{2}[-\/]\d{4}$/.test(dobStr)) {
                            // MM-DD-YYYY or MM/DD/YYYY
                            month = dobStr.substring(0,2);
                            day = dobStr.substring(3,5);
                            year = dobStr.substring(6,10);
                        } else if (/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) {
                            // YYYY-MM-DD
                            year = dobStr.substring(0,4);
                            month = dobStr.substring(5,7);
                            day = dobStr.substring(8,10);
                        }
                        setDobMonth(month);
                        setDobDay(day);
                        setDobYear(year);
                    } else {
                        setDobYear('');
                        setDobMonth('');
                        setDobDay('');
                    }
                } else {
                    setDebugFirestoreData(null);
                    setDob('');
                    setDobYear('');
                    setDobMonth('');
                    setDobDay('');
                }
            } catch (e) {
                Alert.alert('Error', 'Failed to load profile.');
            }
            setLoading(false);
        };
        fetchProfile();
        setEditMode(false);
    }, [navigation]);



    const handleSave = async () => {
        setLoading(true);
        try {
            const user = FIREBASE_AUTH.currentUser;
            if (!user) throw new Error('No user');
            const userRef = doc(FIREBASE_DB, 'Users', user.email); // Use email as doc ID
            let dobString = dob;
            if (dobYear && dobMonth && dobDay) {
                dobString = `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}`;
            }
            await updateDoc(userRef, {
                fullname: fullName,
                gender: gender,
                preferredPaddlingSide: paddlingSide,
                isCancerSurvivor: !!cancerSurvivor,
                isParadragons: !!paradragon,
                weight: weight ? parseFloat(weight) : '',
                weightUnit: weightUnit,
                dateOfBirth: dobString,
            });
            Alert.alert('Success', 'Profile updated!');
        } catch (e) {
            Alert.alert('Error', 'Failed to update profile.');
        }
        setLoading(false);
    };

    const genderOptions = ['Male', 'Female', 'Other'];
    const paddlingSideOptions = ['Left', 'Right', 'Both'];
    const weightUnits = ['kg', 'lbs'];

    if (loading) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Text>Loading...</Text>
                </View>
            </SafeAreaView>
        );
    }
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top','bottom']}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            {/* Debug section removed */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={styles.header}>Profile</Text>
                <TouchableOpacity onPress={() => {
                    if (editMode) {
                        // Reset fields from Firestore data when cancelling edit
                        if (debugFirestoreData) {
                            resetFieldsFromFirestore(debugFirestoreData);
                        }
                    }
                    setEditMode(!editMode);
                }}>
                    <MaterialIcons name={editMode ? 'close' : 'edit'} size={28} color="#333" />
                </TouchableOpacity>
            </View>

            {/* Full Name */}
            <Text style={styles.label}>Full Name</Text>
            <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Full Name"
                editable={editMode}
                selectTextOnFocus={editMode}
            />

            {/* Gender */}
            <Text style={styles.label}>Gender</Text>
            <View style={styles.pickerContainer}>
                <Menu
                    visible={genderMenuVisible}
                    onDismiss={() => setGenderMenuVisible(false)}
                    anchor={
                        <TouchableOpacity
                            style={styles.dropdown}
                            onPress={() => editMode && setGenderMenuVisible(true)}
                            disabled={!editMode}
                        >
                            <Text style={{ color: gender ? 'black' : '#888' }}>
                                {gender || 'Select Gender'}
                            </Text>
                        </TouchableOpacity>
                    }
                >
                    {genderOptions.map(opt => (
                        <Menu.Item key={opt} onPress={() => { setGender(opt); setGenderMenuVisible(false); }} title={opt} />
                    ))}
                </Menu>
            </View>

            {/* Paddling Side */}
            <Text style={styles.label}>Preferred Paddling Side</Text>
            <View style={styles.pickerContainer}>
                <Menu
                    visible={paddlingSideMenuVisible}
                    onDismiss={() => setPaddlingSideMenuVisible(false)}
                    anchor={
                        <TouchableOpacity
                            style={styles.dropdown}
                            onPress={() => editMode && setPaddlingSideMenuVisible(true)}
                            disabled={!editMode}
                        >
                            <Text style={{ color: paddlingSide ? 'black' : '#888' }}>
                                {paddlingSide || 'Select Side'}
                            </Text>
                        </TouchableOpacity>
                    }
                >
                    {paddlingSideOptions.map(opt => (
                        <Menu.Item key={opt} onPress={() => { setPaddlingSide(opt); setPaddlingSideMenuVisible(false); }} title={opt} />
                    ))}
                </Menu>
            </View>

            {/* Email (read-only) */}
            <Text style={styles.label}>Email</Text>
            <TextInput style={[styles.input, { backgroundColor: '#eee' }]} value={email} editable={false} />

            {/* Cancer Survivor */}
            <View style={styles.switchRow}>
                <Text style={styles.label}>Cancer Survivor</Text>
                <Switch
                    value={!!cancerSurvivor}
                    onValueChange={setCancerSurvivor}
                    disabled={!editMode}
                    trackColor={{ false: '#ccc', true: '#4CAF50' }}
                    thumbColor={cancerSurvivor ? '#4CAF50' : '#f4f3f4'}
                />
            </View>

            {/* Paradragon */}
            <View style={styles.switchRow}>
                <Text style={styles.label}>Paradragon</Text>
                <Switch
                    value={!!paradragon}
                    onValueChange={setParadragon}
                    disabled={!editMode}
                    trackColor={{ false: '#ccc', true: '#4CAF50' }}
                    thumbColor={paradragon ? '#4CAF50' : '#f4f3f4'}
                />
            </View>

            {/* Weight */}
            <Text style={styles.label}>Weight</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TextInput
                    style={[styles.input, { flex: 1, marginRight: 10 }]}
                    value={weight}
                    onChangeText={setWeight}
                    placeholder="Weight"
                    keyboardType="numeric"
                    editable={editMode}
                    selectTextOnFocus={editMode}
                />
                <View style={[styles.input, { width: 80, padding: 0, justifyContent: 'center', marginRight: 0 }]}> 
                    <Menu
                        visible={weightUnitMenuVisible}
                        onDismiss={() => setWeightUnitMenuVisible(false)}
                        anchor={
                            <TouchableOpacity
                                style={{ flex: 1, justifyContent: 'center', alignItems: 'center', height: '100%' }}
                                onPress={() => setWeightUnitMenuVisible(true)}
                                disabled={!editMode}
                            >
                                <Text style={{ color: weightUnit ? 'black' : '#888', fontSize: 16 }}>
                                    {weightUnit || 'Unit'}
                                </Text>
                            </TouchableOpacity>
                        }
                    >
                        {weightUnits.map(opt => (
                            <Menu.Item key={opt} onPress={() => { setWeightUnit(opt); setWeightUnitMenuVisible(false); }} title={opt} />
                        ))}
                    </Menu>
                </View>
            </View>

            {/* Date of Birth */}
            <Text style={styles.label}>Date of Birth</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                {/* Month Dropdown */}
                <TouchableOpacity
                    style={[styles.input, { flex: 1, marginRight: 6, padding: 0, justifyContent: 'center', backgroundColor: '#fff' }]}
                    onPress={() => editMode && setDobDropdownType('month')}
                    disabled={!editMode}
                >
                    <Text style={{ color: dobMonth ? 'black' : '#888', fontSize: 16, textAlign: 'center' }}>
                        {dobMonth || 'Month'}
                    </Text>
                </TouchableOpacity>
                {/* Day Dropdown */}
                <TouchableOpacity
                    style={[styles.input, { flex: 1, marginRight: 6, padding: 0, justifyContent: 'center', backgroundColor: '#fff' }]}
                    onPress={() => editMode && setDobDropdownType('day')}
                    disabled={!editMode}
                >
                    <Text style={{ color: dobDay ? 'black' : '#888', fontSize: 16, textAlign: 'center' }}>
                        {dobDay || 'Day'}
                    </Text>
                </TouchableOpacity>
                {/* Year Dropdown */}
                <TouchableOpacity
                    style={[styles.input, { flex: 1, padding: 0, justifyContent: 'center', backgroundColor: '#fff' }]}
                    onPress={() => editMode && setDobDropdownType('year')}
                    disabled={!editMode}
                >
                    <Text style={{ color: dobYear ? 'black' : '#888', fontSize: 16, textAlign: 'center' }}>
                        {dobYear || 'Year'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* DOB Dropdown Modal */}
            <Portal>
                <Modal
                    visible={!!dobDropdownType}
                    onDismiss={() => setDobDropdownType(null)}
                    contentContainerStyle={styles.dobModalContainer}
                    dismissable
                    theme={{ colors: { backdrop: 'rgba(0,0,0,0.3)' } }}
                >
                    <View style={styles.dobModalInner}>
                        <Text style={styles.dobModalTitle}>{
                            dobDropdownType === 'month' ? 'Select Month' : dobDropdownType === 'day' ? 'Select Day' : 'Select Year'
                        }</Text>
                        <ScrollView style={{ maxHeight: 300 }}>
                            {dobDropdownType === 'month' &&
                                [...Array(12)].map((_, i) => {
                                    const month = (i + 1).toString().padStart(2, '0');
                                    return (
                                        <TouchableOpacity
                                            key={month}
                                            style={styles.dobOption}
                                            onPress={() => { setDobMonth(month); setDobDropdownType(null); }}
                                        >
                                            <Text style={styles.dobOptionText}>{month}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            {dobDropdownType === 'day' &&
                                [...Array(31)].map((_, i) => {
                                    const day = (i + 1).toString().padStart(2, '0');
                                    return (
                                        <TouchableOpacity
                                            key={day}
                                            style={styles.dobOption}
                                            onPress={() => { setDobDay(day); setDobDropdownType(null); }}
                                        >
                                            <Text style={styles.dobOptionText}>{day}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            {dobDropdownType === 'year' &&
                                [...Array(100)].map((_, i) => {
                                    const year = (new Date().getFullYear() - i).toString();
                                    return (
                                        <TouchableOpacity
                                            key={year}
                                            style={styles.dobOption}
                                            onPress={() => { setDobYear(year); setDobDropdownType(null); }}
                                        >
                                            <Text style={styles.dobOptionText}>{year}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                        </ScrollView>
                        <TouchableOpacity style={styles.dobModalCancel} onPress={() => setDobDropdownType(null)}>
                            <Text style={{ color: '#4CAF50', fontWeight: 'bold', fontSize: 16 }}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </Modal>
            </Portal>

            {editMode && (
                <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={loading}>
                    <Text style={styles.saveButtonText}>{loading ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
            )}
                </ScrollView>
            </TouchableWithoutFeedback>
        </SafeAreaView>
    );
}

export default SettingsScreen;

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        backgroundColor: '#fff',
        paddingHorizontal: 24,
        paddingBottom: 24,
        paddingTop: 0,
        alignItems: 'stretch',
    },
    header: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 16,
        marginTop: 0,
        alignSelf: 'center',
    },
    label: {
        fontSize: 16,
        marginBottom: 4,
        marginTop: 12,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 5,
        padding: 10,
        marginBottom: 8,
        fontSize: 16,
        backgroundColor: '#fff',
    },
    pickerContainer: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 5,
        marginBottom: 8,
        backgroundColor: '#fff',
    },
    pickerContainerSmall: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 5,
        backgroundColor: '#fff',
        width: 80,
    },
    picker: {
        width: '100%',
        height: 44,
    },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
        marginTop: 8,
    },
    saveButton: {
        backgroundColor: '#4CAF50',
        padding: 16,
        borderRadius: 5,
        alignItems: 'center',
        marginTop: 24,
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    dobModalContainer: {
        backgroundColor: 'white',
        marginHorizontal: 32,
        borderRadius: 10,
        padding: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dobModalInner: {
        width: 250,
        maxHeight: 400,
        backgroundColor: 'white',
        borderRadius: 10,
        padding: 16,
        alignItems: 'center',
    },
    dobModalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    dobOption: {
        width: 200,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        alignItems: 'center',
        backgroundColor: '#f9f9f9',
    },
    dobOptionText: {
        fontSize: 16,
        color: '#333',
    },
    dobModalCancel: {
        marginTop: 12,
        padding: 8,
        alignItems: 'center',
    },
});