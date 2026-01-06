import React, { useEffect, useState } from 'react';
import { Text, View, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

export default function LandingScreen(props) {
    const navigation = useNavigation();

    const [userInfo, setUserInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showCreateClubModal, setShowCreateClubModal] = useState(false);
    const [isCoach, setIsCoach] = useState(false);

    const getData = async () => {
        try {
            const user = FIREBASE_AUTH.currentUser;
            if (user) {
                console.log("Current user UID:", user.uid);
                const usersCollection = collection(FIREBASE_DB, 'Users');
                const q = query(usersCollection, where('id', '==', user.uid));
                const querySnapshot = await getDocs(q);

                if (!querySnapshot.empty) {
                    const userData = querySnapshot.docs[0].data();
                    console.log("User data:", userData);
                    setUserInfo(userData);
                    // Check if user is a coach by club creation
                    const clubsCollection = collection(FIREBASE_DB, 'Clubs');
                    const clubQuery = query(clubsCollection, where('createdBy', '==', user.email));
                    const clubSnapshot = await getDocs(clubQuery);
                    setIsCoach(!clubSnapshot.empty);
                } else {
                    console.log("No such document exists!");
                }
            } else {
                console.log("No user is signed in.");
            }
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        getData();
    }, []);

    const handleAddTimeTrialPress = () => {
        navigation.navigate('AddTimeTrial');
    };

    const handleOfficialAddTimeTrialPress = () => {
        navigation.navigate('DateandDistanceUnitSelection');
    };

    const handleJoinClubPress = () => {
        navigation.navigate('JoinClub');
    };

    const handleTimeTrialReportPress = () => {
        navigation.navigate('TimeTrialReport');
    };

    const handleLogoutPress = async () => {
        try {
            await signOut(FIREBASE_AUTH);
            navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
            });
        } catch (error) {
            console.error("Error logging out:", error);
        }
    };

    const handleCreateClubPress = () => {
        setShowCreateClubModal(true);
    };

    if (loading) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#0000ff" />
                </View>
            </SafeAreaView>
        );
    }

    // isCoach is now set based on club creation
    const isAssistCoach = userInfo?.assist_coach?.length > 0;
    const isPaddler = userInfo?.paddler?.length > 0;
    const isTreasurer = userInfo?.treasurer?.length > 0;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
            <ScrollView contentContainerStyle={styles.container}>
            {userInfo ? (
                <Text style={styles.greeting}>Hi {userInfo.fullname}!</Text>
            ) : (
                <Text style={styles.greeting}>No user information available</Text>
            )}

            <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.button} onPress={handleAddTimeTrialPress}>
                    <View style={styles.buttonContent}>
                        <Ionicons name="time-outline" size={50} color="orange" />
                        <Text style={styles.buttonText}>Add Time Trial</Text>
                    </View>
                </TouchableOpacity>
                <TouchableOpacity style={styles.button} onPress={handleTimeTrialReportPress}>
                    <View style={styles.buttonContent}>
                        <Ionicons name="analytics-outline" size={50} color="orange" />
                        <Text style={styles.buttonText}>Time Trial Report</Text>
                    </View>
                </TouchableOpacity>
                <TouchableOpacity style={styles.button} onPress={handleCreateClubPress}>
                    <View style={styles.buttonContent}>
                        <Ionicons name="create-outline" size={50} color="orange" />
                        <Text style={styles.buttonText}>Create a Club</Text>
                    </View>
                </TouchableOpacity>
                <TouchableOpacity style={styles.button} onPress={handleJoinClubPress}>
                    <View style={styles.buttonContent}>
                        <Ionicons name="person-add-outline" size={50} color="orange" />
                        <Text style={styles.buttonText}>Join a Club</Text>
                    </View>
                </TouchableOpacity>

                {(isCoach || isAssistCoach) && (
                    <TouchableOpacity style={styles.button} onPress={handleOfficialAddTimeTrialPress}>
                        <View style={styles.buttonContent}>
                            <Ionicons name="clipboard-outline" size={50} color="orange" />
                            <Text style={styles.buttonText}>Post Official Time Trial</Text>
                        </View>
                    </TouchableOpacity>
                )}

                {isTreasurer && (
                    <TouchableOpacity style={styles.button} onPress={() => handleButtonPress('Button 6')}>
                        <View style={styles.buttonContent}>
                            <Ionicons name="card-outline" size={50} color="orange" />
                            <Text style={styles.buttonText}>Check Club Dues</Text>
                        </View>
                    </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('ClubManagement')}>
                    <View style={styles.buttonContent}>
                        <Ionicons name="people-outline" size={50} color="orange" />
                        <Text style={styles.buttonText}>My Clubs</Text>
                    </View>
                </TouchableOpacity>
                <TouchableOpacity style={styles.button} onPress={handleLogoutPress}>
                    <View style={styles.buttonContent}>
                        <Ionicons name="log-out-outline" size={50} color="orange" />
                        <Text style={styles.buttonText}>Logout</Text>
                    </View>
                </TouchableOpacity>
            </View>

            {/* Custom Modal for Create Club Confirmation */}
            <Modal
                visible={showCreateClubModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowCreateClubModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>Create a Club</Text>
                        <Text style={{ marginBottom: 20 }}>Only the head coach should create a club. Do you want to continue?</Text>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <TouchableOpacity
                                style={[styles.modalButton, { backgroundColor: '#ccc' }]}
                                onPress={() => setShowCreateClubModal(false)}
                            >
                                <Text style={{ color: '#333', fontWeight: 'bold' }}>No</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, { backgroundColor: '#4CAF50' }]}
                                onPress={() => {
                                    setShowCreateClubModal(false);
                                    navigation.navigate('CreateAClub');
                                }}
                            >
                                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Yes</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    greeting: {
        fontSize: 24,
        marginBottom: 20,
    },
    buttonContainer: {
        width: '100%',
        alignItems: 'center',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    button: {
        width: '100%',
        height: 100,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'flex-start',
        borderRadius: 10,
        marginBottom: 10,
        paddingLeft: 30,
        borderWidth: 2,
        borderColor: '#000000ff',
    },
    buttonContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    buttonText: {
        fontSize: 20,
        color: 'black',
        marginLeft: 10,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 10,
        padding: 24,
        width: 300,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    modalButton: {
        flex: 1,
        marginHorizontal: 10,
        minWidth: 90,
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
