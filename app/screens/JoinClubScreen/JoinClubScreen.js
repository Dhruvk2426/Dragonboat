import React, { useState, useLayoutEffect } from 'react';
import { Modal } from 'react-native';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { FIREBASE_DB, FIREBASE_AUTH } from '../../firebase/config';

function JoinClubScreen({ navigation }) {
  const [clubCode, setClubCode] = useState('');
  const [clubName, setClubName] = useState('');
  const [clubFound, setClubFound] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joining, setJoining] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Helper to actually join the club after modal confirmation
  const doJoinClub = async () => {
    if (joining) {
      console.log('[JoinClubScreen] Already joining, aborting duplicate join.');
      return;
    }
    setJoining(true);
    console.log('[JoinClubScreen] Join button pressed. Starting join process...');
    try {
      setShowJoinModal(false);
      const code = clubCode.trim().toUpperCase();
      console.log('[JoinClubScreen] Club code to join:', code);
      const clubsRef = collection(FIREBASE_DB, 'Clubs');
      const q = query(clubsRef, where('clubCode', '==', code));
      const snapshot = await getDocs(q);
      console.log('[JoinClubScreen] getDocs result:', snapshot.empty ? 'empty' : 'found club(s)');
      if (snapshot.empty) {
        console.log('[JoinClubScreen] No club found for code:', code);
        setJoining(false);
        return;
      }
      const clubDoc = snapshot.docs[0];
      const clubRef = clubDoc.ref;
      const clubData = clubDoc.data();
      console.log('[JoinClubScreen] Club doc ref:', clubRef.path, 'clubData:', clubData);
      const currentUser = FIREBASE_AUTH.currentUser;
      if (!currentUser) {
        console.log('[JoinClubScreen] No currentUser.');
        Alert.alert('Authentication Error', 'Please log in again.');
        setJoining(false);
        return;
      }
      const userEmail = currentUser.email ? currentUser.email.toLowerCase() : '';
      const userRef = doc(FIREBASE_DB, 'Users', userEmail);
      const userSnap = await getDoc(userRef);
      console.log('[JoinClubScreen] userSnap.exists:', userSnap.exists());
      if (!userSnap.exists()) {
        console.log('[JoinClubScreen] User doc not found for email:', userEmail);
        Alert.alert('User Not Found', 'Please create your user profile.');
        setJoining(false);
        return;
      }
      const userData = userSnap.data();
      const userName = userData.fullname || '';
      console.log('[JoinClubScreen] userEmail:', userEmail, 'userName:', userName);
      const memberRef = doc(collection(clubRef, 'members'), userEmail);
      const memberSnap = await getDoc(memberRef);
      console.log('[JoinClubScreen] memberSnap.exists:', memberSnap.exists());
      if (memberSnap.exists()) {
        console.log('[JoinClubScreen] Already a member of this club.');
        setInfoMessage('You are already a member of this club.');
        setSuccessMessage('');
        setJoining(false);
        return;
      }
      console.log('[JoinClubScreen] Creating member doc:', memberRef.path);
      await setDoc(memberRef, {
        email: userEmail,
        fullname: userName,
        joinedAt: new Date().toISOString(),
        uid: userEmail,
      });
      console.log('[JoinClubScreen] Member doc created. Updating user paddler array.');
      await updateDoc(userRef, {
        paddler: arrayUnion(code),
      });
      console.log('[JoinClubScreen] Successfully joined club:', clubData.clubName);
      setSuccessMessage(`You have successfully joined ${clubData.clubName}!`);
      setInfoMessage('');
      Alert.alert(
        'Success',
        `You have successfully joined ${clubData.clubName}!`,
        [
          {
            text: 'OK',
            onPress: () => {
              setClubFound(false);
              setClubCode('');
              navigation.reset({
                index: 0,
                routes: [
                  { name: 'Bottom', params: { screen: 'Landing' } },
                ],
              });
            },
          },
        ]
      );
    } catch (err) {
      console.error('[JoinClubScreen] Error in doJoinClub:', err);
      if (err && err.stack) {
        console.log('[JoinClubScreen] Error stack:', err.stack);
      }
      Alert.alert('Error', err.message || 'Something went wrong.');
    } finally {
      setJoining(false);
    }
  };

  const handleJoinClub = async () => {
    try {
      setInfoMessage('');
      setSuccessMessage('');
      const code = clubCode.trim().toUpperCase();
      console.log('[JoinClubScreen] Entered code:', code);
      if (!code) {
        Alert.alert('Missing Club Code', 'Please enter a club code.');
        return;
      }
      const clubsRef = collection(FIREBASE_DB, 'Clubs');
      const q = query(clubsRef, where('clubCode', '==', code));
      const snapshot = await getDocs(q);
      console.log('[JoinClubScreen] Clubs query snapshot.empty:', snapshot.empty);
      if (snapshot.empty) {
        setInfoMessage('This club code is invalid or does not exist.');
        setClubFound(false);
        setShowJoinModal(false);
        return;
      }
      const clubDoc = snapshot.docs[0];
      const clubRef = clubDoc.ref;
      const clubData = clubDoc.data();
      setClubName(clubData.clubName);
      setClubFound(true);
      setShowJoinModal(true);
      console.log('[JoinClubScreen] Club found:', clubData.clubName, 'clubRef:', clubRef.path);
      // Wait for modal action
      return;
    } catch (err) {
      console.error('[JoinClubScreen] Error:', err);
      if (err && err.stack) {
        console.log('[JoinClubScreen] Error stack:', err.stack);
      }
      Alert.alert('Error', err.message || 'Something went wrong.');
    }
  };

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
      title: 'Join a Club',
    });
  }, [navigation]);

  return (
    <View style={styles.outerContainer}>
      <View style={styles.container}>
        <TextInput
          style={styles.input}
          placeholder="Enter Club Code"
          value={clubCode}
          onChangeText={text => {
            setClubCode(text);
            setInfoMessage('');
            setSuccessMessage('');
            if (!text) {
              setInfoMessage('');
              setSuccessMessage('');
              setClubFound(false);
              setShowJoinModal(false);
            }
          }}
          autoCapitalize="characters"
        />
        <TouchableOpacity style={styles.joinButton} onPress={handleJoinClub}>
          <Text style={styles.joinButtonText}>Join Club</Text>
        </TouchableOpacity>
        {infoMessage ? (
          <View style={{ marginTop: 16, alignItems: 'center' }}>
            <Text style={{ color: 'red', fontSize: 16 }}>{infoMessage}</Text>
          </View>
        ) : null}
        {successMessage ? (
          <View style={{ marginTop: 16, alignItems: 'center' }}>
            <Text style={{ color: 'green', fontSize: 16 }}>{successMessage}</Text>
          </View>
        ) : null}
        {clubFound && (
          <View style={styles.clubInfoContainer}>
            <Text style={styles.clubNameText}>Club Name: {clubName}</Text>
          </View>
        )}
        {/* Custom Join Modal */}
        <Modal
          visible={showJoinModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowJoinModal(false)}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ backgroundColor: 'white', borderRadius: 10, padding: 24, width: '80%', alignItems: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>Join Club</Text>
              <Text style={{ fontSize: 16, marginBottom: 24 }}>Do you want to join {clubName}?</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
                <TouchableOpacity style={[styles.joinButton, { backgroundColor: '#ccc', flex: 1, marginRight: 8 }]} onPress={() => setShowJoinModal(false)}>
                  <Text style={[styles.joinButtonText, { color: '#333' }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.joinButton, { flex: 1, marginLeft: 8, opacity: joining ? 0.6 : 1 }]}
                  onPress={doJoinClub}
                  disabled={joining}
                >
                  <Text style={styles.joinButtonText}>{joining ? 'Joining...' : 'Join'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  grayBackButton: {
    width: '90%',
    alignSelf: 'center',
    marginTop: 70,
    marginBottom: 10,
    backgroundColor: '#ccc',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  grayBackButtonText: {
    color: '#333',
    fontSize: 20,
    fontWeight: 'bold',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  input: {
    height: 50,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 20,
    fontSize: 16,
  },
  joinButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  clubInfoContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  clubNameText: {
    fontSize: 16,
    fontStyle: 'italic',
  },
  emergencyBackButtonVisible: {
    width: '100%',
    backgroundColor: 'red',
    paddingVertical: 24,
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    elevation: 10,
  },
  emergencyBackButtonTextVisible: {
    color: 'white',
    fontSize: 26,
    fontWeight: 'bold',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});

export default JoinClubScreen;
