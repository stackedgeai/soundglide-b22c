import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import React, { useContext, useEffect, useState } from 'react';
import { Button, Icon, Text, makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import { Alert, DeviceEventEmitter, Share, View } from 'react-native';
import { formatDateText, formatTime, toDate } from 'api/util';
import { CachedImage } from '@georstat/react-native-image-cache';
import { buildCardLink, getBusiness } from 'api/firebase';
import { registerToCard, unregisterFromCard } from 'api/card';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { getAuthUID, getUserData } from 'api/auth';
import UserAvatar from 'components/UserAvatar';
import GlobalContext from 'contexts/GlobalContext';

const USERS_COUNT = 5;

export default function CardItem({navigation, item, onRegistered, onUnregistered})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const globals = useContext(GlobalContext);

    const [business, setBusiness] = useState(null);
    const [registering, setRegistering] = useState(false);
    const [registeredUsers, setRegisteredUsers] = useState([]);

    useEffect(() =>
    {
        reloadRegisteredUsers();
        getBusiness(item?.business_id).then(data =>
        {
            setBusiness(data);
        });
        const listener = DeviceEventEmitter.addListener('registerCard', card_id =>
        {
            if(card_id && card_id === item?.id)
            {
                onPressRegister();
            }
        });
        return () => listener.remove();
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

    const onPressEdit = () =>
    {
        if(item && navigation)
            navigation.navigate("Create Card", {card: item, business_id: item?.business_id});
    }

    const onPressShare = async () =>
    {
        if(item)
        {
            const link = await buildCardLink(item?.id, item?.title, item?.image);
            if(link)
                Share.share(link);
        }
    }

    const onPressRegister = async () =>
    {
        setRegistering(true);
        const myData = await getUserData(getAuthUID());
        if(myData)
            setRegisteredUsers(curr => [myData, ...curr]);
        await registerToCard(item?.id);
        setRegistering(false);
        if(onRegistered)
            onRegistered();
    }

    const onPressUnregister = async () =>
    {
        Alert.alert("Unregister", "Are you sure you want to unregister from this event?", [
            {
                text: "No",
                style: "default"
            },
            {
                text: "Yes",
                style: "destructive",
                onPress: async () =>
                {
                    setRegistering(true);
                    setRegisteredUsers(curr => curr?.filter(obj => obj?.uid !== getAuthUID()));
                    await unregisterFromCard(item?.id);
                    setRegistering(false);
                    if(onUnregistered)
                        onUnregistered();         
                }
            }
        ]);
    }

    const onPress = () =>
    {
        if(isRegistered())
            onPressUnregister();
        else
        {
            if(item?.isFree)
                onPressRegister();
            else
                navigation.navigate("Register Card", {item: item});
        }
    }

    const onPressAvatar = async () =>
    {
        navigation.navigate("Registered Users", {item: item});
    }

    const isRegistered = () =>
    {
        const id = getAuthUID();
        return item?.registered_users?.length && id
            && item?.registered_users?.includes(id);
    }

    return (
        <View style={styles.container}>
            <View style={styles.childContainer}>
                {
                !item?.image ? null :
                <CachedImage
                    resizeMode='cover'
                    borderRadius={10}
                    source={item?.image}
                    style={styles.image}
                    placeholderStyle={{backgroundColor: 'transparent'}}
                />
                }
                <View style={styles.titleRow}>
                    <Text style={styles.titleText}>{item?.title}</Text>
                    <View style={{flexDirection: 'row'}}>
                        {
                        globals.user?.company !== business?.company &&
                        globals?.type !== 'admin'
                        ? null :
                        <Button
                            type="clear"
                            onPress={onPressEdit}
                            buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                            icon={
                                <Icon
                                    size={20}
                                    name='pencil'
                                    type='font-awesome'
                                    color={shared.primary.color}
                                />
                            }
                        />
                        }
                        <View style={{width: 10}} />
                        <Button
                            type="clear"
                            onPress={onPressShare}
                            buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                            icon={
                                <Icon
                                    size={20}
                                    name='share-alt'
                                    type='font-awesome'
                                    color={shared.primary.color}
                                />
                            }
                        />
                    </View>
                </View>
                <View style={styles.descriptionView}>
                    <Text>
                        {item?.description}
                    </Text>
                </View>
                <View style={styles.priceDateRow}>
                    <View style={{minHeight: 35, flexDirection: 'row', alignItems: 'center'}}>
                        {registeredUsers?.slice(0, Math.min(registeredUsers?.length, USERS_COUNT))?.map((user, index) => (
                            <TouchableOpacity key={user?.uid} onPress={onPressAvatar}>
                                <View
                                    style={[styles.userIconView,
                                        {marginLeft: index === 0 ? 0 : -13}
                                    ]}
                                >
                                    <UserAvatar
                                        size={10}
                                        style={styles.avatarStyle}
                                        uri={
                                            index === Math.min(registeredUsers?.length, USERS_COUNT) - 1 && registeredUsers?.length - USERS_COUNT > 0
                                            ? ''
                                            : user?.photoURL
                                        }
                                        name={
                                            index === Math.min(registeredUsers?.length, USERS_COUNT) - 1 && registeredUsers?.length - USERS_COUNT > 0
                                            ? `+ ${registeredUsers?.length - USERS_COUNT + 1}`
                                            : user?.displayName
                                        }
                                    />
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <Text style={styles.dateText}>
                        {formatDateText(toDate(item?.startsAt))} @ {formatTime(toDate(item?.startsAt))} - {formatTime(toDate(item?.endsAt))}
                    </Text>
                    <Text style={styles.priceText}>
                        {
                        item?.isFree
                        ? 'Free'
                        : `${parseFloat(item?.price).toFixed(2)}`
                        }
                    </Text>
                </View>
                <Button
                    radius={10}
                    onPress={onPress}
                    loading={registering}
                    color={isRegistered() ? 'error' : 'success'}
                    titleStyle={{fontWeight: '500'}}
                    title={isRegistered() ? "Unregister" : "Register"}
                    containerStyle={{width: wp(50), alignSelf: 'center', marginTop: 10}}
                />
            </View>
        </View>
    );
}

const useStyles = makeStyles(theme => ({
    container: {
        flex: 1,
        width: wp(95),
        borderRadius: 15,
        alignSelf: 'center',
        backgroundColor: theme.colors.list_item
    },
    childContainer: {
        flex: 1,
        margin: 10,
        padding: 10,
        borderWidth: 1,
        borderRadius: 10,
        borderColor: theme.colors.primary,
        backgroundColor: theme.colors.list_item
    },
    titleRow: {
        paddingBottom: 10,
        borderBottomWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderBottomColor: theme.colors.primary
    },
    titleText: {
        fontSize: 16,
        width: wp(60),
        fontWeight: '500'
    },
    descriptionView: {
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.grey2
    },
    priceDateRow: {
        marginVertical: 5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    dateText: {
        fontSize: 12,
        color: theme.colors.grey2
    },
    priceText: {
        fontSize: 18,
        fontWeight: '600',
        color: theme.colors.success
    },
    image: {
        height: 175,
        width: '100%',
        marginBottom: 10
    },
    avatarStyle: {
        width: 25,
        height: 25,
        alignSelf: 'center'
    },
    userIconView: {
        padding: 1,
        borderRadius: 50,
        backgroundColor: theme.colors.list_item
    }
}));