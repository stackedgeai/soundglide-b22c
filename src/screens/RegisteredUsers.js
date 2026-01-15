import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import React, { useCallback, useEffect, useState } from 'react';
import { Button, Divider, Text, makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import { View } from 'react-native';
import { getUserData } from 'api/auth';
import { FlatList } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DEFAULT_NAME } from 'utils/global';
import UserAvatar from 'components/UserAvatar';

export default function RegisteredUsers({navigation, route})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const item = route?.params?.item;

    const [registeredUsers, setRegisteredUsers] = useState([]);

    useEffect(() =>
    {
        reloadRegisteredUsers();
    }, []);

    const reloadRegisteredUsers = () =>
    {
        const promises = [];
        for(var i = 0; i < item?.registered_users?.length; i++)
        {
            promises.push(getUserData(item?.registered_users[i]));
        }
        Promise.all(promises).then(users => setRegisteredUsers(users || []));
    }

    const renderUser = useCallback(({item}) => (
        <View style={styles.userItemView}>
            <UserAvatar
                size={20}
                style={styles.avatarStyle}
                uri={item?.photoURL}
                name={item?.displayName}
            />
            <Text style={styles.userName}>{item?.displayName || DEFAULT_NAME}</Text>
        </View>
    ), []);

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.headerRow}>
                <Button
                    type='clear'
                    onPress={() => navigation.goBack()}
                    buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                    icon={{size: 30, type: 'ionicon', name: 'chevron-back', color: shared.black.color}}
                />
                <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
                    <Text style={styles.title}>Registered Users</Text>
                </View>
                <Button
                    disabled
                    type='clear'
                    buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                    icon={{size: 30, type: 'ionicon', name: 'chevron-back', color: shared.background.backgroundColor}}
                />
            </View>
            <FlatList
                data={registeredUsers}
                renderItem={renderUser}
                keyExtractor={(item) => item.id}
                ItemSeparatorComponent={() => <Divider />}
            />
        </SafeAreaView>
    );
}

const useStyles = makeStyles(theme => ({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background
    },
    headerRow: {
        marginBottom: 15,
        flexDirection: 'row',
    },
    title: {
        fontSize: 20,
        textAlign: 'center',
    },
    userItemView: {
        margin: 15,
        flexDirection: 'row',
        alignItems: 'center'
    },
    userName: {
        fontSize: 16,
        fontWeight: '500',
        marginHorizontal: 10,
        color: theme.colors.black
    },
    avatarStyle: {
        width: 50,
        height: 50,
        alignSelf: 'center'
    },
}));