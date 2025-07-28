import React, { useEffect, useState } from 'react';
import { Text, View, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { FIREBASE_AUTH, FIREBASE_DB } from '../../firebase/config';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

export default function LandingScreen(props) {
    const navigation = useNavigation();

    const [userInfo, setUserInfo] = useState(null);
    const [loading, setLoading] = useState(true);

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
        Alert.alert(
            "Create a Club",
            "Only the head coach should create a club. Do you want to continue?",
            [
                {
                    text: "No",
                    onPress: () => console.log("No Pressed"),
                    style: "cancel"
                },
                { text: "Yes", onPress: () => navigation.navigate('CreateAClub') }
            ]
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0000ff" />
            </View>
        );
    }

    const isCoach = userInfo?.coach?.length > 0;
    const isAssistCoach = userInfo?.assist_coach?.length > 0;
    const isPaddler = userInfo?.paddler?.length > 0;
    const isTreasurer = userInfo?.treasurer?.length > 0;

    return (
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

                {isCoach && (
                    <TouchableOpacity style={styles.button} onPress={() => handleButtonPress('Button 7')}>
                        <View style={styles.buttonContent}>
                            <Ionicons name="trophy-outline" size={50} color="orange" />
                            <Text style={styles.buttonText}>Race Management</Text>
                        </View>
                    </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.button} onPress={handleLogoutPress}>
                    <View style={styles.buttonContent}>
                        <Ionicons name="log-out-outline" size={50} color="orange" />
                        <Text style={styles.buttonText}>Logout</Text>
                    </View>
                </TouchableOpacity>
            </View>
        </ScrollView>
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
});
