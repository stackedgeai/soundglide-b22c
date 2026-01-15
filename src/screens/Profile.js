import { Alert, Modal, Share, View } from 'react-native';
import { Button, Icon, Text, makeStyles } from '@rneui/themed';
import React, { useContext, useMemo, useState } from 'react';
import { deleteUser, getAuthUID, getCurrentAuthUser, reauthenticate } from 'api/auth';
import { ScrollView, TouchableOpacity } from 'react-native-gesture-handler';
import { buildUserInviteLink } from 'api/firebase';
import { deleteGroupChat } from 'api/chat';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';
import Dialog from "react-native-dialog";
import UserAvatar from 'components/UserAvatar';
import Pdf from 'react-native-pdf';

export default function Profile({navigation})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const globals = useContext(GlobalContext);

    const [password, setPassword] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [deleteFormVisible, setDeleteFormVisible] = useState(false);
    const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);

    const clearDialog = (hide = true) =>
    {
        setPassword('');
        setDeleting(false);
        if(hide)
            setDeleteFormVisible(false);
    }

    const performDeletion = async () =>
    {
        for(var i = 0; i < globals.groups?.length; i++)
        {
            deleteGroupChat(globals.groups[i]?.id);
        }
        await deleteUser();
        await globals.logOut();
        clearDialog();
        globals.alert("Success", "Successful", "The account and its' data was deleted successfully.");
    }

    const onPressLogout = () =>
    {
        if(getAuthUID())
        {
            Alert.alert(
                "Log out",
                "Are you sure you want to log out?",
                [
                    {text: "No", style: 'cancel'},
                    {text: "Yes", style: 'destructive', onPress: () => globals.logOut()}
                ]
            );
        }
    }

    const onPressDelete = async () =>
    {
        if(deleting)
        {
            console.log("Already deleting...");
            globals.alert("Error", "Please wait", "Deletion in progress...");
            return;
        }
        if(password?.length)
        {
            setDeleting(true);
            const success = await reauthenticate(password);
            if(success)
            {
                await performDeletion();
            }
            else
            {
                clearDialog(false);
                globals.alert("Error", "Incorrect password", "Please try again with a different password.");
            }
        }
        else if(globals.provider !== 'password' && globals.uid?.length)
        {
            await performDeletion();
        }
        else
        {
            globals.alert("Error", "Incorrect password", "Please try again with a different password.")
        }
    }

    const onPressShare = async () =>
    {
        const obj = await buildUserInviteLink(globals.uid, globals.displayName);
        if(obj)
            await Share.share(obj);
    }

    return useMemo(() => (
        <ScrollView
            contentContainerStyle={styles.container}
            style={{backgroundColor: styles.container.backgroundColor}}
        >
            <View style={{flex: 1, alignItems: 'center'}}>
                <View style={{alignItems: 'flex-end'}}>
                    <TouchableOpacity onPress={() => globals.showProfileSheet()}>
                        <UserAvatar
                            size={40}
                            uri={globals.profilePic}
                            name={globals.displayName}
                            style={styles.avatarStyle}
                        />
                    </TouchableOpacity>
                    <Icon
                        size={14}
                        type='ionicon'
                        name='create-outline'
                        color={shared.primary.color}
                        onPress={() => globals.showProfileSheet()}
                    />
                </View>
                <Text style={{fontSize: 18, fontWeight: '500', marginBottom: 15, marginTop: 10}}>
                {
                globals.user?.uid
                ?
                `${globals.displayName}`
                :
                `Not logged in`
                }
                </Text>
                {
                globals.user?.uid
                ?
                <Button
                    type='clear'
                    title="Edit Profile"
                    onPress={() => globals.showProfileSheet()}
                    icon={{size: 18, type: 'ionicon', name: 'create-outline', color: shared.primary.color}}
                />
                :
                null
                }
                <Button
                    type='clear'
                    title="Invite Friends"
                    onPress={() => navigation.navigate("Invite Friends")}
                    icon={{size: 18, type: 'ionicon', name: 'person-add-outline', color: shared.primary.color}}
                />
                <Button
                    type='clear'
                    title="Registered Events"
                    onPress={() => navigation.navigate("My Events")}
                />
                <Button
                    type='clear'
                    title="Claimed Promotions"
                    onPress={() => navigation.navigate("My Promotions")}
                />
                {
                /*globals.user?.uid
                ?
                <Button
                    type='clear'
                    title="Share My Profile"
                    onPress={() => onPressShare()}
                    icon={{size: 18, type: 'ionicon', name: 'share-outline', color: shared.primary.color}}
                />
                :
                null*/
                }
                {
                globals.user?.uid
                ?
                null
                :
                <Button
                    radius={10}
                    title="Log in"
                    buttonStyle={{marginVertical: 20}}
                    onPress={() => globals.showLoginSheet()}
                    icon={{size: 18, type: 'ionicon', name: 'log-in-outline', color: shared.white.color}}
                />
                }
                <View style={{flex: 1, justifyContent: 'flex-end'}}>
                    {
                    !globals.user?.uid
                    ?
                    null
                    :
                    <Button
                        type='clear'
                        title="Log out"
                        onPress={onPressLogout}
                        titleStyle={{color: shared.primary.color}}
                        icon={{size: 18, type: 'ionicon', name: 'log-out-outline', color: shared.primary.color}}
                    />
                    }
                    <Button
                        type='clear'
                        title="Privacy Policy"
                        onPress={() => setShowPrivacyPolicy(true)}
                        icon={{size: 18, type: 'ionicon', name: 'document-outline', color: shared.primary.color}}
                    />
                    {
                    globals.uid && globals.type === 'user'
                    ?
                    <Button
                        type='clear'
                        title="Delete Account"
                        onPress={() => setDeleteFormVisible(true)}
                        icon={{size: 18, type: 'ionicon', name: 'person-remove-outline', color: shared.primary.color}}
                    />
                    :
                    null
                    }
                </View>
            </View>
            <Dialog.Container visible={deleteFormVisible}>
                <Dialog.Title>Account and data deletion</Dialog.Title>
                <Dialog.Description>
                    {
                    globals.provider === 'password'
                    ?
                    `Enter password for ${getCurrentAuthUser()?.email} to delete the account and its' data.`
                    :
                    "Do you want to delete the account and all of its' data?"
                    }
                </Dialog.Description>
                {
                globals.provider === 'password'
                ?
                <Dialog.Input
                    value={password}
                    secureTextEntry
                    selectTextOnFocus
                    placeholder='Password'
                    textContentType='oneTimeCode'
                    onChangeText={text => setPassword(text)}
                />
                :
                null
                }
                <Dialog.Button
                    label="Cancel"
                    onPress={clearDialog}
                />
                <Dialog.Button
                    label="Confirm"
                    onPress={async () =>
                    {
                        await onPressDelete();
                    }}
                />
            </Dialog.Container>
            <Modal
                animationType="slide"
                visible={showPrivacyPolicy}
            >
                <Pdf
                    style={{
                        width: '100%',
                        height: '100%'
                    }}
                    trustAllCerts={false}
                    source={{
                        uri: 'https://firebasestorage.googleapis.com/v0/b/soundglide-41873.appspot.com/o/Privacy%20Policy.pdf?alt=media&token=ac0a992f-ccfd-4241-8a78-bbade15c83e0',
                        cache: true
                    }}
                />
                <Button
                    radius={100}
                    onPress={() => setShowPrivacyPolicy(false)}
                    containerStyle={{
                        top: 50,
                        left: 25,
                        position: 'absolute'
                    }}
                    icon={
                        <Icon
                            size={30}
                            color='white'
                            type='ionicon'
                            name='chevron-back'
                        />
                    }
                />
            </Modal>
        </ScrollView>
    ),
    [styles, globals.user]);
}

const useStyles = makeStyles(theme => ({
    container: {
        flexGrow: 1,
        paddingVertical: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.background
    },
    avatarStyle: {
        width: 80,
        height: 80,
        alignSelf: 'center'
    }
}));