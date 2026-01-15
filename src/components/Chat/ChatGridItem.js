import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Platform, View } from 'react-native';
import { Badge, Text, makeStyles } from '@rneui/themed';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';
import { CachedImage } from '@georstat/react-native-image-cache';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { useIsFocused } from '@react-navigation/native';
import { getUserData } from 'api/auth';
import { getBusiness } from 'api/firebase';
import { getChatSeen } from 'api/chat';
import UserAvatar from 'components/UserAvatar';
import { getCompany } from 'api/company';

export const ITEM_HEIGHT = Math.min(hp(22), Platform.isPad ? 225 : 160);

export default function ChatGridItem({navigation, business_item, group_chat, onPress = null})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const focused = useIsFocused();
    const globals = useContext(GlobalContext);
    
    // the customer that's chatting to this business
    // useful if this profile is an employee type
    const [user, setUser] = useState(null);
    const [business, setBusiness] = useState(business_item || null);
    const [groupSeen, setGroupSeen] = useState(null);

    useEffect(() =>
    {
        if(focused && group_chat)
        {
            getChatSeen(group_chat?.group_id).then(out =>
            {
                if(out)
                    setGroupSeen(out);
            });
        }
    },
    [focused, group_chat]);

    useEffect(() =>
    {
        if(group_chat?.business_id)
        {
            getBusiness(group_chat?.business_id).then(data =>
            {
                if(data)
                    setBusiness(data);
            });
        }
        // the logged in user is an employee and this is chat is to customer
        if(globals.uid && group_chat && group_chat?.user_id !== globals.uid)
        {
            getUserData(group_chat?.user_id).then(async data =>
            {
                if(data)
                {
                    if(data?.type === "employee")
                    {
                        const company = await getCompany(data?.company);
                        setUser({...data, displayName: company?.name || data?.displayName});
                    }
                    else
                        setUser(data);
                }
            });
        }
    },
    [globals.uid]);

    const onPressItem = () =>
    {
        if(!business && !group_chat)
            return;
        if(onPress)
        {
            onPress(business, group_chat);
        }
        else
        {
            navigation?.navigate("Chat", {
                business: business,
                group_chat: group_chat
            })
        }
    };

    return useMemo(() => (
        <TouchableOpacity onPress={onPressItem}>
            <Animated.View
                entering={FadeIn}
                exiting={FadeOut}
                style={styles.container(group_chat || business)}
            >
                <View>
                    {/* Check if we have user data to display their avatar, or business/custom chat data for an icon */}
                    {
                    user
                    ?
                    <View>
                        {/* Display user's photo if available, otherwise use a default avatar */}
                        {user?.photoURL ? (
                            <UserAvatar
                                size={36}
                                uri={user?.photoURL}
                                name={user?.displayName}
                                style={styles.itemIcon}
                            />
                        ) : (
                            // Use a default avatar if the user's photo is missing
                            <UserAvatar
                                size={36}
                                name={user?.displayName}
                                style={styles.itemIcon}
                            />
                        )}
                        {/* Display the business icon as a badge if available (for chats where an employee is chatting with a customer of a business) */}
                        {business?.icon ? (
                            <CachedImage
                                resizeMode='cover'
                                borderRadius={100}
                                source={business?.icon}
                                style={shared.tinyAvatarBadge}
                                placeholderStyle={{backgroundColor: 'transparent'}}
                            />
                        ) : null}
                    </View>
                    :
                    /* Display the main icon for business or custom chats if available */
                    (group_chat?.custom || business?.icon) ? (
                        <CachedImage
                            resizeMode='cover'
                            borderRadius={100}
                            source={group_chat?.custom ? group_chat?.icon : business?.icon}
                            style={styles.itemIcon}
                            placeholderStyle={{backgroundColor: 'transparent'}}
                        />
                    ) : (
                        // Use a default avatar if the business or custom chat icon is missing
                        <UserAvatar
                            name={group_chat?.custom ? group_chat?.name : business?.name}
                            style={styles.itemIcon}
                        />
                    )
                    }
                    {/* Display badge for unseen messages if there are any */}
                    {
                    Math.max(group_chat?.total_messages - groupSeen?.seen_msg_index, 0) > 0
                    ?
                    <Badge
                        textStyle={{fontWeight: '600', fontSize: 16}}
                        containerStyle={{position: 'absolute', top: 0, right: 0}}
                        badgeStyle={{borderWidth: 0, width: 25, height: 25, borderRadius: 50}}
                        value={Math.max(group_chat?.total_messages - groupSeen?.seen_msg_index, 0)}
                    />
                    :
                    null
                    }
                </View>
                <View style={styles.parentView}>
                    <Text
                        numberOfLines={2}
                        ellipsizeMode='tail'
                        style={styles.businessName}
                    >
                        {/* Display user's name and business name if both are available (for employee chats), otherwise just the chat name */}
                        {user ? `${user?.displayName || 'Unknown'} - ` : ''}{
                            /* Display the chat name (custom or business) or 'Unknown Business' if missing */
                            group_chat?.custom ? group_chat?.name : business?.name || 'Unknown Business'
                        }
                    </Text>
                </View>
            </Animated.View>
        </TouchableOpacity>
    ),
    [user, business, group_chat, styles, navigation, globals.user]);
}

const useStyles = makeStyles(theme => ({
    container: (item) => ({
        width: wp(30),
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: hp(2),
        paddingHorizontal: wp(2),
        height: ITEM_HEIGHT,
        backgroundColor: item ? theme.colors.list_item : 'transparent'
    }),
    parentView: {
        flex: 1,
        width: wp(30),
        paddingHorizontal: 10,
        alignItems: 'center',
        justifyContent: 'flex-end'
    },
    businessName: {
        marginTop: 10,
        fontWeight: '500',
        textAlign: 'center',
        fontSize: Platform.isPad ? 18 : 14
    },
    itemIcon: {
        borderRadius: 100,
        width: Math.min(wp(20), 100),
        height: Math.min(wp(20), 100),
        backgroundColor: 'transparent'
    }
}));
