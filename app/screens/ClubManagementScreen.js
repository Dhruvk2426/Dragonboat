import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FIREBASE_AUTH, FIREBASE_DB } from '../firebase/config';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';

export default function ClubManagementScreen({ navigation }) {
  const [confirmModal, setConfirmModal] = useState({ visible: false, action: null, club: null, message: '', successMsg: '' });
  // ...existing code...
  const [myClubs, setMyClubs] = useState([]);
  const [memberClubs, setMemberClubs] = useState([]);
  const [selectedClub, setSelectedClub] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [clubInfo, setClubInfo] = useState({ clubName: '', phone: '', website: '', contactEmail: '' });
  const [clubMembers, setClubMembers] = useState([]); // [{email, fullName, id}]
  const [transferModal, setTransferModal] = useState({ visible: false, club: null, candidates: [], onSelect: null });
  const [loading, setLoading] = useState(true);
  const user = FIREBASE_AUTH.currentUser;

  useEffect(() => {
    if (user && user.email) {
      fetchClubs();
    } else {
      setLoading(false);
    }
  }, [user]);

  // Helper: fetch members subcollection for a club
  const fetchClubMembers = async (clubId) => {
    const membersSubRef = collection(FIREBASE_DB, 'Clubs', clubId, 'members');
    const membersSnap = await getDocs(membersSubRef);
    return membersSnap.docs.map(docSnap => ({
      email: docSnap.data().email,
      fullName: docSnap.data().fullname || docSnap.data().fullName || docSnap.data().name || docSnap.data().email,
      id: docSnap.id
    }));
  };

  const fetchClubs = async () => {
    setLoading(true);
    try {
      if (!user || !user.email) {
        setMyClubs([]);
        setMemberClubs([]);
        setLoading(false);
        return;
      }
      const clubsRef = collection(FIREBASE_DB, 'Clubs');
      // Clubs created by user
      const myClubsQuery = query(clubsRef, where('createdBy', '==', user.email));
      const myClubsSnap = await getDocs(myClubsQuery);
      const my = myClubsSnap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));

      // Clubs where user is a member (but not creator) - check members subcollection
      const allClubsSnap = await getDocs(clubsRef);
      const member = [];
      for (const docSnap of allClubsSnap.docs) {
        const clubData = docSnap.data();
        if (clubData.createdBy === user.email) continue;
        // Check members subcollection
        const membersSubRef = collection(FIREBASE_DB, 'Clubs', docSnap.id, 'members');
        const membersSnap = await getDocs(membersSubRef);
        const memberEmails = membersSnap.docs.map(m => m.data().email);
        // If the user is a member, add to member array
        if (memberEmails.includes(user.email)) {
          member.push({ id: docSnap.id, ...clubData, members: memberEmails });
        }
      }
      setMyClubs(my);
      setMemberClubs(member);
    } catch (e) {
      Alert.alert('Error', 'Failed to fetch clubs.');
      console.log('DEBUG: fetchClubs error', e);
    }
    setLoading(false);
  };

  const handleLeaveClub = async (club) => {
    // If user is creator, handle transfer or delete
    if (club.createdBy === user.email) {
      // Fetch all members (from subcollection)
      const members = await fetchClubMembers(club.id);
      // Exclude self from candidates
      const candidates = members.filter(m => m.email !== user.email);
      if (candidates.length === 0) {
        // Only creator left, delete club
        setConfirmModal({
          visible: true,
          action: async () => {
            try {
              await deleteDoc(doc(FIREBASE_DB, 'Clubs', club.id));
              await fetchClubs();
              setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: `${club.clubName || club.name} has been deleted.` });
            } catch (e) {
              setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: 'Failed to delete club.' });
            }
          },
          club,
          message: `You are the only member. Leaving will delete ${club.clubName || club.name}. Continue?`,
          successMsg: ''
        });
      } else {
        // Prompt to select new owner
        setTransferModal({
          visible: true,
          club,
          candidates,
          onSelect: async (newOwner) => {
            try {
              // Update club's createdBy
              await updateDoc(doc(FIREBASE_DB, 'Clubs', club.id), { createdBy: newOwner.email });
              // Remove self from members array
              const clubRef = doc(FIREBASE_DB, 'Clubs', club.id);
              const updatedMembers = (club.members || []).filter(m => m !== user.email);
              await updateDoc(clubRef, { members: updatedMembers });
              // Remove self from members subcollection
              const memberSubRef = collection(FIREBASE_DB, 'Clubs', club.id, 'members');
              const membersSnap = await getDocs(memberSubRef);
              for (const memberDoc of membersSnap.docs) {
                const memberData = memberDoc.data();
                if (memberData.email === user.email) {
                  await deleteDoc(doc(FIREBASE_DB, 'Clubs', club.id, 'members', memberDoc.id));
                  break;
                }
              }
              // Remove club from user's paddler, coach, and treasurer arrays
              const userRef = doc(FIREBASE_DB, 'Users', user.email);
              const userSnap = await getDocs(query(collection(FIREBASE_DB, 'Users'), where('email', '==', user.email)));
              if (!userSnap.empty) {
                const userDoc = userSnap.docs[0];
                const paddlerArr = userDoc.data().paddler || [];
                const coachArr = userDoc.data().coach || [];
                const treasurerArr = userDoc.data().treasurer || [];
                await updateDoc(userRef, {
                  paddler: paddlerArr.filter(cid => cid !== club.id),
                  coach: coachArr.filter(cid => cid !== club.id),
                  treasurer: treasurerArr.filter(cid => cid !== club.id)
                });
              }
              await fetchClubs();
              setTransferModal({ visible: false, club: null, candidates: [], onSelect: null });
              setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: `Ownership transferred to ${newOwner.fullName || newOwner.email}. You have left ${club.clubName || club.name}.` });
            } catch (e) {
              setTransferModal({ visible: false, club: null, candidates: [], onSelect: null });
              setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: 'Failed to transfer ownership.' });
            }
          }
        });
      }
    } else {
      // Not creator, normal leave
      setConfirmModal({
        visible: true,
        action: async () => {
          try {
            // Remove from user's paddler array
            const userRef = doc(FIREBASE_DB, 'Users', user.email);
            const userSnap = await getDocs(query(collection(FIREBASE_DB, 'Users'), where('email', '==', user.email)));
            if (!userSnap.empty) {
              const userDoc = userSnap.docs[0];
              const paddlerArr = userDoc.data().paddler || [];
              await updateDoc(userRef, { paddler: paddlerArr.filter(cid => cid !== club.id) });
            }
            // Remove from club's members array
            const clubRef = doc(FIREBASE_DB, 'Clubs', club.id);
            await updateDoc(clubRef, { members: (club.members || []).filter(m => m !== user.email) });
            // Remove from members subcollection
            const memberSubRef = collection(FIREBASE_DB, 'Clubs', club.id, 'members');
            const membersSnap = await getDocs(memberSubRef);
            for (const memberDoc of membersSnap.docs) {
              const memberData = memberDoc.data();
              if (memberData.email === user.email) {
                await deleteDoc(doc(FIREBASE_DB, 'Clubs', club.id, 'members', memberDoc.id));
                break;
              }
            }
            await fetchClubs();
            setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: `You have left ${club.clubName || club.name}.` });
          } catch (e) {
            setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: 'Failed to leave club.' });
          }
        },
        club,
        message: `Are you sure you want to leave ${club.clubName || club.name}?`,
        successMsg: ''
      });
    }
  };

  const handleRemoveMember = async (memberEmail, memberId, memberFullName) => {
  try {
    // Remove from club's members array
    const clubRef = doc(FIREBASE_DB, 'Clubs', selectedClub.id);
    const clubSnap = await getDocs(query(collection(FIREBASE_DB, 'Clubs'), where('id', '==', selectedClub.id)));
    let updatedMembers = (selectedClub.members || []).filter(m => m !== memberEmail);
    await updateDoc(clubRef, { members: updatedMembers });
    // Remove from user's paddler array
    const userRef = doc(FIREBASE_DB, 'Users', memberEmail);
    const userSnap = await getDocs(query(collection(FIREBASE_DB, 'Users'), where('email', '==', memberEmail)));
    if (!userSnap.empty) {
      const userDoc = userSnap.docs[0];
      const paddlerArr = userDoc.data().paddler || [];
      await updateDoc(userRef, { paddler: paddlerArr.filter(cid => cid !== selectedClub.id) });
    }
    // Remove from members subcollection
    await deleteDoc(doc(FIREBASE_DB, 'Clubs', selectedClub.id, 'members', memberId));
    await handleSelectClub(selectedClub);
    setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: `${memberFullName} removed from club.` });
  } catch (e) {
    setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: 'Failed to remove member.' });
  }
};

  // No longer needed: handleCoachLeaveClub

  // Handle selecting a club to view/edit
  const handleSelectClub = async (club) => {
    setSelectedClub(club);
    setClubInfo({
      clubName: club.clubName || club.name || '',
      phone: club.contactPhone || club.phone || '',
      website: club.website || '',
      contactEmail: club.contactEmail || ''
    });
    // Fetch members for this club
    const members = await fetchClubMembers(club.id);
    setClubMembers(members);
    setEditMode(false);
  };

  // Handle deleting a club
  const handleDeleteClub = (club) => {
    setConfirmModal({
      visible: true,
      action: async () => {
        try {
          await deleteDoc(doc(FIREBASE_DB, 'Clubs', club.id));
          await fetchClubs();
          setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: `${club.clubName || club.name} has been deleted.` });
        } catch (e) {
          setConfirmModal({ visible: true, action: null, club: null, message: '', successMsg: 'Failed to delete club.' });
        }
      },
      club,
      message: `Are you sure you want to delete ${club.clubName || club.name}? This cannot be undone!`,
      successMsg: ''
    });
  };

  if (loading) return <View style={{ flex:1, justifyContent:'center', alignItems:'center' }}><Text>Loading...</Text></View>;

  // If a club is selected, show club details (without the long gray back button)
  if (selectedClub) {
    const isCreator = selectedClub.createdBy === user.email;
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 0 }}>
            <Text style={[styles.header, { flex: 1 }]}>{isCreator ? 'Edit Club Info' : 'Club Info'}</Text>
            {isCreator && !editMode && (
              <TouchableOpacity style={[styles.iconButton, { marginLeft: 8, marginBottom: 0, alignSelf: 'auto' }]} onPress={() => setEditMode(true)}>
                <Text style={{ fontSize: 20, color: '#2196F3' }}>✏️</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={{ marginBottom: 16 }}>
            {isCreator && (
              <>
                <Text style={{ fontWeight: 'bold' }}>Club Code:</Text>
                <Text style={{ marginBottom: 8 }}>{selectedClub.clubCode || selectedClub.id}</Text>
              </>
            )}
            <Text style={{ fontWeight: 'bold' }}>Club Name:</Text>
            {isCreator && editMode ? (
              <TextInput
                style={styles.input}
                onChangeText={text => setClubInfo({ ...clubInfo, clubName: text })}
                value={clubInfo.clubName}
                placeholder="Club Name"
              />
            ) : (
              <Text style={{ marginBottom: 8 }}>{clubInfo.clubName}</Text>
            )}
            <Text style={{ fontWeight: 'bold' }}>Phone Number:</Text>
            {isCreator && editMode ? (
              <TextInput
                style={styles.input}
                onChangeText={text => setClubInfo({ ...clubInfo, phone: text })}
                value={clubInfo.phone}
                placeholder="Phone Number"
                keyboardType="phone-pad"
              />
            ) : (
              <Text style={{ marginBottom: 8 }}>{clubInfo.phone}</Text>
            )}
            <Text style={{ fontWeight: 'bold' }}>Website:</Text>
            {isCreator && editMode ? (
              <TextInput
                style={styles.input}
                onChangeText={text => setClubInfo({ ...clubInfo, website: text })}
                value={clubInfo.website}
                placeholder="Website"
                autoCapitalize="none"
              />
            ) : (
              <Text style={{ marginBottom: 8 }}>{clubInfo.website}</Text>
            )}
            <Text style={{ fontWeight: 'bold' }}>Contact Email:</Text>
            {isCreator && editMode ? (
              <TextInput
                style={styles.input}
                onChangeText={text => setClubInfo({ ...clubInfo, contactEmail: text })}
                value={clubInfo.contactEmail}
                placeholder="Contact Email"
                autoCapitalize="none"
                keyboardType="email-address"
              />
            ) : (
              <Text style={{ marginBottom: 8 }}>{clubInfo.contactEmail}</Text>
            )}
          </View>
          {/* Edit button moved up next to header */}
          {isCreator && editMode && (
            <TouchableOpacity
              style={[styles.saveButton]}
              onPress={async () => {
                // Save changes to Firestore
                try {
                  const clubRef = doc(FIREBASE_DB, 'Clubs', selectedClub.id);
                  await updateDoc(clubRef, {
                    clubName: clubInfo.clubName,
                    phone: clubInfo.phone,
                    website: clubInfo.website,
                    contactEmail: clubInfo.contactEmail
                  });
                  setEditMode(false);
                  setSelectedClub({ ...selectedClub, ...clubInfo });
                } catch (e) {
                  Alert.alert('Error', 'Failed to update club info.');
                }
              }}
            >
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold', letterSpacing: 1 }}>Save</Text>
            </TouchableOpacity>
          )}
          {/* Only show member list if creator */}
          {isCreator && (
            <>
              <View style={{ width: '100%', alignItems: 'center' }}>
                <TouchableOpacity
                  style={[
                    styles.clubRowButton,
                    {
                      backgroundColor: '#4CAF50',
                      marginBottom: 16,
                      minWidth: 200,
                      paddingHorizontal: 24,
                      paddingVertical: 12,
                      alignSelf: 'left',
                      justifyContent: 'flex-start',
                      alignItems: 'center',
                      flexDirection: 'row',
                    },
                  ]}
                  onPress={() => navigation.navigate('ClubTimeTrialsScreen', { clubId: selectedClub.id, clubName: selectedClub.clubName || selectedClub.name })}
                >
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16, textAlign: 'center' }}>Manage Time Trials</Text>
                  </View>
                </TouchableOpacity>
              </View>
              <Text style={styles.header}>Members</Text>
              {clubMembers.filter(member => member.email !== selectedClub.createdBy).length === 0 && <Text style={{ color: '#888', marginBottom: 16 }}>No members found.</Text>}
              {clubMembers.filter(member => member.email !== selectedClub.createdBy).map(member => (
                <View key={member.email} style={styles.memberRow}>
                  <Text style={{ marginRight: 8 }}>{member.fullName}</Text>
                  <TouchableOpacity
                    disabled={member.email === user.email}
                    onPress={() => {
                      if (member.email !== user.email) {
                        setConfirmModal({
                          visible: true,
                          action: async () => {
                            await handleRemoveMember(member.email, member.id, member.fullName);
                          },
                          club: selectedClub,
                          message: `Remove ${member.fullName} from club?`,
                          successMsg: ''
                        });
                      }
                    }}
                    style={[styles.removeButton, member.email === user.email && { opacity: 0.5 }]}
                  >
                    <Text style={{ color: '#fff' }}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))}
              {/* Manage Time Trials Modal and member selection fully removed; now handled by ClubTimeTrialsScreen */}
            </>
          )}
          {/* Only show a simple back button (not the long gray one) */}
          <TouchableOpacity onPress={() => setSelectedClub(null)} style={[styles.iconButton, { alignSelf: 'center', marginTop: 24 }]}> 
            <Text style={{ color: '#2196F3', fontSize: 18 }}>← Back</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <TouchableOpacity style={styles.topBackButton} onPress={() => navigation.goBack()}>
          <Text style={{ color: '#2196F3', fontSize: 18 }}>← Back</Text>
        </TouchableOpacity>
        <ScrollView contentContainerStyle={styles.container}>
          {myClubs.length > 0 && (
            <>
              <Text style={styles.header}>My Clubs</Text>
              {myClubs.map(club => (
                <View key={club.id} style={styles.clubRow}>
                  <Text style={styles.clubNameFixed}>{club.clubName || club.name}</Text>
                  <View style={styles.buttonGroup}>
                    <TouchableOpacity onPress={() => handleSelectClub(club)} style={styles.clubRowButton}>
                      <Text style={{ color: '#2196F3', textAlign: 'center' }}>View</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleLeaveClub(club)} style={[styles.clubRowButton, { backgroundColor: '#f44336' }]}> 
                      <Text style={{ color: '#fff', textAlign: 'center' }}>Leave</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteClub(club)} style={[styles.clubRowButton, { backgroundColor: '#333' }]}> 
                      <Text style={{ color: '#fff', textAlign: 'center' }}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </>
          )}
          {memberClubs.length > 0 && (
            <>
              <Text style={styles.header}>Clubs I'm a Member Of</Text>
              {memberClubs.map(club => (
                <View key={club.id} style={styles.clubRow}>
                  <Text style={styles.clubNameFixed}>{club.clubName || club.name}</Text>
                  <View style={styles.buttonGroup}>
                    <TouchableOpacity onPress={() => handleSelectClub(club)} style={styles.clubRowButton}>
                      <Text style={{ color: '#2196F3', textAlign: 'center' }}>View</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleLeaveClub(club)} style={[styles.clubRowButton, { backgroundColor: '#f44336' }]}> 
                      <Text style={{ color: '#fff', textAlign: 'center' }}>Leave</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </>
          )}
          {myClubs.length === 0 && memberClubs.length === 0 && (
            <Text style={{ color: '#888', marginBottom: 16 }}>You are not a member of any clubs.</Text>
          )}
        </ScrollView>
      </SafeAreaView>
      {/* Confirmation Modal */}
      <Modal
        visible={confirmModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModal({ visible: false, action: null, club: null, message: '', successMsg: '' })}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: '#fff', padding: 24, borderRadius: 8, minWidth: 260, alignItems: 'center' }}>
            {confirmModal.successMsg ? (
              <>
                <Text style={{ fontSize: 16, marginBottom: 16 }}>{confirmModal.successMsg}</Text>
                <TouchableOpacity onPress={() => setConfirmModal({ visible: false, action: null, club: null, message: '', successMsg: '' })} style={[styles.leaveButton, { backgroundColor: '#4CAF50', marginLeft: 0 }]}> 
                  <Text style={{ color: '#fff' }}>OK</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={{ fontSize: 16, marginBottom: 16 }}>{confirmModal.message}</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 8 }}>
                  <TouchableOpacity
                    onPress={() => setConfirmModal({ visible: false, action: null, club: null, message: '', successMsg: '' })}
                    style={[
                      styles.confirmButton,
                      { backgroundColor: '#888', marginRight: 12 },
                    ]}
                  >
                    <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>No</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={async () => {
                      setConfirmModal({ ...confirmModal, visible: false });
                      await confirmModal.action();
                    }}
                    style={[
                      styles.confirmButton,
                      { backgroundColor: '#4CAF50', marginLeft: 12 },
                    ]}
                  >
                    <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>Yes</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
      {/* Transfer Ownership Modal */}
      <Modal
        visible={transferModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setTransferModal({ visible: false, club: null, candidates: [], onSelect: null })}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: '#fff', padding: 24, borderRadius: 8, minWidth: 260, alignItems: 'center' }}>
            <Text style={{ fontSize: 16, marginBottom: 16 }}>Select a new owner for {transferModal.club?.clubName || transferModal.club?.name}:</Text>
            {transferModal.candidates.map(candidate => (
              <TouchableOpacity key={candidate.email} onPress={async () => {
                setTransferModal({ ...transferModal, visible: false });
                await transferModal.onSelect(candidate);
              }} style={[styles.leaveButton, { backgroundColor: '#2196F3', marginBottom: 8, minWidth: 120 }]}> 
                <Text style={{ color: '#fff', textAlign: 'center' }}>{candidate.fullName || candidate.email}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={() => setTransferModal({ visible: false, club: null, candidates: [], onSelect: null })} style={[styles.leaveButton, { backgroundColor: '#888', marginLeft: 0, minWidth: 120 }]}> 
              <Text style={{ color: '#fff', textAlign: 'center' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  topBackButton: {
    alignSelf: 'flex-start',
    marginBottom: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 8,
    marginBottom: 8,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  iconButton: {
    backgroundColor: 'transparent',
    padding: 6,
    borderRadius: 20,
    alignSelf: 'flex-end',
    marginBottom: 8,
  },
  container: { flexGrow: 1, padding: 24, backgroundColor: '#fff' },
  header: { fontSize: 22, fontWeight: 'bold', marginVertical: 16 },
  clubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    minHeight: 44,
  },
  clubNameFixed: {
    fontSize: 18,
    marginRight: 10,
    flex: 1,
    flexShrink: 1,
    overflow: 'hidden',
    includeFontPadding: false,
  },
  buttonGroup: {
    flexDirection: 'row',
    flexShrink: 0,
    gap: 8,
  },
  clubRowButton: {
    minWidth: 70,
    maxWidth: 90,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginLeft: 0,
    marginRight: 0,
    backgroundColor: '#e3f2fd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  removeButton: { backgroundColor: '#f44336', padding: 6, borderRadius: 5, marginLeft: 8 },
  backButton: { backgroundColor: '#333', padding: 12, borderRadius: 5, marginTop: 24, alignItems: 'center' },
  confirmButton: {
    minWidth: 100,
    paddingVertical: 12,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    minWidth: 120,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 8,
    elevation: 2,
  },
});
