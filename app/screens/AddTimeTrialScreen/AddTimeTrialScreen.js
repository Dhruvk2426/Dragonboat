import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert } from 'react-native';
import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';
import { doc, collection, getDocs } from 'firebase/firestore';
import { Picker } from '@react-native-picker/picker';

// Utility function to format time
const formatTime = (timeString) => {
    const [hours, minutes, seconds] = timeString.split(':').map(Number);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

// Utility function to format date
const formatDate = (dateString) => {
    const date = new Date(dateString);
    return `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}/${date.getFullYear()}`;
};

const TimeTrialReportScreen = () => {
    const [timeTrials, setTimeTrials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [paddlingSide, setPaddlingSide] = useState('');
    const [boatType, setBoatType] = useState('');
    const [distance, setDistance] = useState('');
    const [uniqueDistances, setUniqueDistances] = useState([]);

    useEffect(() => {
        const fetchTimeTrials = async () => {
            try {
                const user = FIREBASE_AUTH.currentUser;
                if (!user) {
                    Alert.alert('Not Logged In', 'Please log in to view your time trials.');
                    return;
                }

                const userDocRef = doc(FIREBASE_DB, 'Users', user.email);
                const timeTrialsCollection = collection(userDocRef, 'timeTrials');
                const timeTrialsSnapshot = await getDocs(timeTrialsCollection);

                if (timeTrialsSnapshot.empty) {
                    Alert.alert('No Time Trials', 'You have not recorded any time trials yet.');
                    setTimeTrials([]);
                    setUniqueDistances([]);
                    return;
                }

                const timeTrialsList = timeTrialsSnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                setTimeTrials(timeTrialsList);

                // Extract unique distances
                const distances = timeTrialsList.map(trial => `${trial.distance} ${trial.distanceUnit}`);
                setUniqueDistances(Array.from(new Set(distances)));
            } catch (err) {
                console.error('Error fetching time trials:', err);
                setError('Failed to load time trials.');
            } finally {
                setLoading(false);
            }
        };

        fetchTimeTrials();
    }, []);

    const renderItem = ({ item }) => (
        <View style={styles.timeTrialContainer}>
            <Text style={styles.label}>Boat Type:</Text>
            <Text>{item.boatType}</Text>
            <Text style={styles.label}>Distance:</Text>
            <Text>{item.distance} {item.distanceUnit}</Text>
            <Text style={styles.label}>Time:</Text>
            <Text>{formatTime(item.time)}</Text>
            <Text style={styles.label}>Date:</Text>
            <Text>{formatDate(item.date)}</Text>
            {item.paddlingSide && (
                <>
                    <Text style={styles.label}>Paddling Side:</Text>
                    <Text>{item.paddlingSide}</Text>
                </>
            )}
            <Text style={styles.label}>TT Type:</Text>
            <Text>{item.TTtype}</Text>
        </View>
    );

    if (loading) {
        return <ActivityIndicator size="large" color="#0000ff" style={styles.loader} />;
    }

    if (error) {
        return (
            <View style={styles.container}>
                <Text>{error}</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.dropdownContainer}>
                <Picker
                    selectedValue={paddlingSide}
                    onValueChange={(itemValue) => setPaddlingSide(itemValue)}
                    style={styles.picker}
                >
                    <Picker.Item label="Paddling Side" value="" />
                    <Picker.Item label="Left" value="left" />
                    <Picker.Item label="Right" value="right" />
                </Picker>

                <Picker
                    selectedValue={boatType}
                    onValueChange={(itemValue) => setBoatType(itemValue)}
                    style={styles.picker}
                >
                    <Picker.Item label="Boat Type" value="" />
                    <Picker.Item label="OC1" value="OC1" />
                    <Picker.Item label="OC2" value="OC2" />
                    <Picker.Item label="V1" value="V1" />
                    <Picker.Item label="Perg" value="Perg" />
                </Picker>

                <Picker
                    selectedValue={distance}
                    onValueChange={(itemValue) => setDistance(itemValue)}
                    style={styles.picker}
                >
                    <Picker.Item label="Distance" value="" />
                    {uniqueDistances.map((dist, index) => (
                        <Picker.Item key={index} label={dist} value={dist} />
                    ))}
                </Picker>
            </View>

            <FlatList
                data={timeTrials}
                renderItem={renderItem}
                keyExtractor={item => item.id}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#f5f5f5',
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    timeTrialContainer: {
        padding: 15,
        marginVertical: 10,
        backgroundColor: '#fff',
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    label: {
        fontWeight: 'bold',
    },
    dropdownContainer: {
        marginBottom: 20,
    },
    picker: {
        height: 50,
        width: '100%',
        marginBottom: 10,
    },
});

export default TimeTrialReportScreen;
