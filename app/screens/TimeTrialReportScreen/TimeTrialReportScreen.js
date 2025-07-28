import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert, Button } from 'react-native';
import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';
import { doc, collection, getDocs } from 'firebase/firestore';
import { Menu, Provider } from 'react-native-paper';

const formatTime = (timeString) => {
    const [hours, minutes, seconds] = timeString.split(':').map(Number);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const TimeTrialReportScreen = () => {
    const [timeTrials, setTimeTrials] = useState([]);
    const [filteredTrials, setFilteredTrials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [paddlingSide, setPaddlingSide] = useState(null);
    const [boatType, setBoatType] = useState(null);
    const [distance, setDistance] = useState(null);
    const [paddlingSideMenuVisible, setPaddlingSideMenuVisible] = useState(false);
    const [boatTypeMenuVisible, setBoatTypeMenuVisible] = useState(false);
    const [distanceMenuVisible, setDistanceMenuVisible] = useState(false);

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
                    setFilteredTrials([]);
                    return;
                }

                const timeTrialsList = timeTrialsSnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                setTimeTrials(timeTrialsList);
                setFilteredTrials(timeTrialsList);
            } catch (err) {
                console.error('Error fetching time trials:', err);
                setError('Failed to load time trials.');
            } finally {
                setLoading(false);
            }
        };

        fetchTimeTrials();
    }, []);

    useEffect(() => {
        const parseDate = (dateString) => {
            // Date format MM/DD/YYYY
            const [month, day, year] = dateString.split('/').map(Number);
            return new Date(year, month - 1, day);
        };
    
        let filtered = timeTrials;
    
        if (paddlingSide && boatType !== 'V1') {
            filtered = filtered.filter(trial => trial.paddlingSide === paddlingSide);
        }
        if (boatType) {
            filtered = filtered.filter(trial => trial.boatType === boatType);
        }
        if (distance) {
            filtered = filtered.filter(trial => `${trial.distance} ${trial.distanceUnit}` === distance);
        }
    
        // Sort by date in descending order
        filtered = filtered.sort((a, b) => parseDate(b.date) - parseDate(a.date));
    
        setFilteredTrials(filtered);
    }, [paddlingSide, boatType, distance, timeTrials]);
    

    const renderHeader = () => (
        <View style={styles.tableHeader}>
            <Text style={styles.headerText}>Date</Text>
            <Text style={[styles.headerText, styles.smallColumn]}>Boat Type</Text>
            <Text style={styles.headerText}>Distance</Text>
            <Text style={styles.headerText}>Time</Text>
            <Text style={[styles.headerText, styles.smallColumn]}>Paddling Side</Text>
        </View>
    );

    const renderItem = ({ item }) => (
        <View style={[styles.tableRow, item.TTtype === 'Official' && styles.officialTimeTrial]}>
            <Text style={styles.rowText}>{item.date}</Text>
            <View style={styles.borderRight} />
            <Text style={[styles.rowText, styles.smallColumn]}>{item.boatType}</Text>
            <View style={styles.borderRight} />
            <Text style={styles.rowText}>{item.distance} {item.distanceUnit}</Text>
            <View style={styles.borderRight} />
            <Text style={styles.rowText}>{formatTime(item.time)}</Text>
            <View style={styles.borderRight} />
            <Text style={[styles.rowText, styles.smallColumn]}>{item.paddlingSide || 'N/A'}</Text>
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

    const distances = [...new Set(timeTrials.map(trial => `${trial.distance} ${trial.distanceUnit}`))];

    return (
        <Provider>
            <View style={styles.container}>
                <View style={styles.dropdownContainer}>
                    <View style={styles.dropdownColumn}>
                        {boatType !== 'V1' && (
                            <Menu
                                visible={paddlingSideMenuVisible}
                                onDismiss={() => setPaddlingSideMenuVisible(false)}
                                anchor={<Button title={paddlingSide || "Paddling Side"} onPress={() => setPaddlingSideMenuVisible(true)} />}
                            >
                                <Menu.Item onPress={() => setPaddlingSide(null)} title="All" />
                                <Menu.Item onPress={() => setPaddlingSide('Left')} title="Left" />
                                <Menu.Item onPress={() => setPaddlingSide('Right')} title="Right" />
                            </Menu>
                        )}
                    </View>

                    <View style={styles.dropdownColumn}>
                        <Menu
                            visible={boatTypeMenuVisible}
                            onDismiss={() => setBoatTypeMenuVisible(false)}
                            anchor={<Button title={boatType || "Boat Type"} onPress={() => setBoatTypeMenuVisible(true)} />}
                        >
                            <Menu.Item onPress={() => setBoatType(null)} title="All" />
                            <Menu.Item onPress={() => setBoatType('OC1')} title="OC1" />
                            <Menu.Item onPress={() => setBoatType('OC2')} title="OC2" />
                            <Menu.Item onPress={() => setBoatType('V1')} title="V1" />
                            <Menu.Item onPress={() => setBoatType('Perg')} title="Perg" />
                        </Menu>
                    </View>

                    <View style={styles.dropdownColumn}>
                        <Menu
                            visible={distanceMenuVisible}
                            onDismiss={() => setDistanceMenuVisible(false)}
                            anchor={<Button title={distance || "Distance"} onPress={() => setDistanceMenuVisible(true)} />}
                        >
                            <Menu.Item onPress={() => setDistance(null)} title="All" />
                            {distances.map(dist => (
                                <Menu.Item key={dist} onPress={() => setDistance(dist)} title={dist} />
                            ))}
                        </Menu>
                    </View>
                </View>
                <View style={styles.table}>
                    <FlatList
                        data={filteredTrials}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        ListHeaderComponent={renderHeader}
                    />
                </View>
                <View style={styles.keyContainer}>
                    <Text style={styles.keyText}>Official Time Trials are highlighted in red.</Text>
                </View>
            </View>
        </Provider>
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
    table: {
        flexDirection: 'column',
        borderColor: '#000',
        borderWidth: 1,
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#ddd',
        padding: 10,
        borderBottomWidth: 1,
        borderColor: '#000',
    },
    headerText: {
        flex: 1,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    smallColumn: {
        flex: 0.5,
    },
    tableRow: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 10,
        borderBottomWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
    },
    rowText: {
        flex: 1,
        textAlign: 'center',
        fontSize: 11,
    },
    borderRight: {
        borderRightWidth: 1,
        borderColor: '#ddd',
        height: '100%',
    },
    officialTimeTrial: {
        backgroundColor: '#ffcccc',
    },
    dropdownContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    dropdownColumn: {
        flex: 1,
        marginHorizontal: 5,
    },
    keyContainer: {
        marginTop: 20,
        padding: 10,
        backgroundColor: '#fff',
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    keyText: {
        textAlign: 'center',
        color: '#ff0000',
    },
});

export default TimeTrialReportScreen;
